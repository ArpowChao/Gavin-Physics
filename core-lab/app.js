/* 自動產生，請勿直接修改：改 js/ 裡的檔案後執行 wave-lab/tools/stamp.py */
/* ../wave-lab/js/core.js */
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
/* ../wave-lab/js/mascot.js */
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
/* ../wave-lab/js/stage.js */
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
/* ../wave-lab/js/art.js */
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
/* js/course.js */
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
;
/* js/sheets.js */
/*
 * sheets.js：各章「知識點」頁最上面的總整理表（網址 #know-章號）。沒有總整理的章，只列各關知識點。
 */
WL.COURSE.sheets = {
  1: {
    title: '單位總整理', intro: '基本單位像七塊積木，前綴詞在前面加上倍數，導出單位用積木組出來。',
    html: `
    <section class="sh a"><h2><i>1</i>基本單位<small>只有七個，不能再拆</small></h2>
      <table><thead><tr><th>物理量</th><th>單位</th><th>讀法</th></tr></thead><tbody>
      ${[['長度', 'm', '公尺'], ['質量', 'kg', '公斤'], ['時間', 's', '秒'], ['電流', 'A', '安培'], ['溫度', 'K', '克耳文'], ['物質量', 'mol', '莫耳'], ['光強度', 'cd', '燭光']].map(r => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td><td>${r[2]}</td></tr>`).join('')}</tbody></table>
      <p class="tip2">公斤 kg 雖然有 k，它本身就是基本單位。</p></section>
    <section class="sh b"><h2><i>2</i>前綴詞<small>換成 10 的次方</small></h2>
      <table><thead><tr><th>符號</th><th>讀法</th><th>倍數</th><th>例子</th></tr></thead><tbody>
      ${[['G', '吉', 9, 'GHz'], ['M', '百萬', 6, 'MHz'], ['k', '千', 3, 'km'], ['c', '厘', -2, 'cm'], ['m', '毫', -3, 'mm'], ['μ', '微', -6, 'μm'], ['n', '奈', -9, 'nm']].map(r => `<tr class="${r[0] === 'c' ? 'odd' : ''}"><td><b>${r[0]}</b></td><td>${r[1]}</td><td>10<sup>${String(r[2]).replace('-', '−')}</sup></td><td>${r[3]}</td></tr>`).join('')}</tbody></table>
      <p class="tip2">除了厘（c），每一階都差 1000 倍。</p></section>
    <section class="sh c"><h2><i>3</i>導出單位<small>照公式組出來</small></h2>
      <table><thead><tr><th>物理量</th><th>怎麼來</th><th>單位</th><th>拆成基本單位</th></tr></thead><tbody>
      ${[['速度', '位移 ÷ 時間', 'm/s', 'm/s'], ['加速度', '速度變化 ÷ 時間', 'm/s²', 'm/s²'], ['力', '質量 × 加速度', 'N 牛頓', 'kg·m/s²'], ['功、能量', '力 × 距離', 'J 焦耳', 'kg·m²/s²'], ['功率', '功 ÷ 時間', 'W 瓦特', 'kg·m²/s³'], ['頻率', '1 ÷ 週期', 'Hz 赫', '1/s'], ['電量', '電流 × 時間', 'C 庫侖', 'A·s'], ['電壓', '能量 ÷ 電量', 'V 伏特', 'kg·m²/(A·s³)']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><b>${r[2]}</b></td><td>${r[3]}</td></tr>`).join('')}</tbody></table>
      <p class="tip2">庫侖（C）不是基本單位，安培（A）才是。這是大考最愛設的陷阱。</p></section>
    <section class="sh d"><h2><i>4</i>換算三步驟<small>以 500 nm 為例</small></h2>
      <ol><li><span>看前綴詞</span><b>n = 10<sup>−9</sup></b></li><li><span>換成 10 的次方</span><b>500 nm = 500 × 10<sup>−9</sup> m</b></li><li><span>前面留一位數</span><b>5 × 10<sup>−7</sup> m</b></li></ol></section>`,
  },
};
;
/* js/art.js */
/*
 * art.js：高一24 關的情境插圖與「火箭發射台」場景（原創 SVG）。圖示沿用 wave-lab/js/art.js。
 */
(function () {
  const B = (m, x, y, s) => WL.bird(m, `x="${x}" y="${y}" width="${s}" height="${s}"`);
  const wrap = s => `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
  const ball = (x, y, r, c, d, t) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${d}" stroke-width="3"/><path d="M${x - r * .55} ${y - r * .4}q${r * .25} -${r * .35} ${r * .6} -${r * .35}" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/><text x="${x}" y="${y + r * .38}" text-anchor="middle" font-size="${r * 1.1}" font-weight="800" fill="#fff">${t}</text>`;
  const arrow = (x1, y1, x2, y2, c, w) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (k) => `${(x2 - 13 * Math.cos(a + k)).toFixed(1)} ${(y2 - 13 * Math.sin(a + k)).toFixed(1)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}M${p(.6)}L${x2} ${y2}L${p(-.6)}" fill="none" stroke="${c}" stroke-width="${w || 5}"/>`; };
  const old = WL.art, dots = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  WL.art = {
    scale: wrap(`<circle cx="112" cy="104" r="86" fill="#fff" stroke="#A9A1F2" stroke-width="4" stroke-dasharray="4 9"/><circle cx="112" cy="104" r="52" fill="#DCE6FF" stroke="#7C93EE" stroke-width="4"/><circle cx="112" cy="104" r="20" fill="#FFD9CC" stroke="#F07F45" stroke-width="4"/><circle cx="112" cy="104" r="5" fill="#FF793F"/><path d="M178 160l26 26" stroke="#20253C" stroke-width="12"/>${B('wow', 214, 78, 92)}`),
    atom: wrap(`<circle cx="176" cy="100" r="74" fill="#E2E8FF" stroke="#9AA5C6" stroke-width="3" stroke-dasharray="4 8"/><path d="M10 58h64M10 100h56M10 142h64M64 48l12 10 -12 10M56 90l12 10 -12 10M64 132l12 10 -12 10" fill="none" stroke="#FFB23E" stroke-width="5"/><text x="176" y="150" text-anchor="middle" font-size="40" font-weight="800" fill="#5547DC">?</text>${ball(176, 100, 13, '#FF793F', '#B8431A', '')}${[[128, 58], [226, 78], [204, 156]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="7" fill="#395FE9" stroke="#fff" stroke-width="2.5"/>`).join('')}${B('think', 250, 108, 70)}`),
    forces: wrap(`${dots(14, i => { const a = i * 2.4, q = 52 * Math.sqrt((i + .4) / 14); return `<circle cx="${(116 + q * Math.cos(a)).toFixed(1)}" cy="${(100 + q * Math.sin(a)).toFixed(1)}" r="16" fill="${i % 2 ? '#B4BDD4' : '#FF793F'}" stroke="#fff" stroke-width="3"/>`; })}${arrow(116, 28, 116, 48, '#5547DC', 6)}${arrow(116, 172, 116, 152, '#5547DC', 6)}${arrow(34, 100, 56, 100, '#5547DC', 6)}${B('think', 206, 62, 100)}`),
    decay: wrap(`${dots(32, i => `<circle cx="${38 + i % 8 * 24}" cy="${50 + Math.floor(i / 8) * 28}" r="9" fill="${(i * 7) % 32 < 16 ? '#FF793F' : '#D5DBEE'}"/>`)}<path d="M236 38h56M236 104h56M242 38q0 28 22 33q-22 5 -22 33M286 38q0 28 -22 33q22 5 22 33" fill="none" stroke="#20253C" stroke-width="5"/><path d="M250 96q14 -14 28 0z" fill="#FFC83D"/>${B('think', 222, 114, 80)}`),
    spring: wrap(`<rect x="34" y="16" width="110" height="10" rx="4" fill="#7E88A8"/><path d="M89 26v8l20 7 -40 12 40 12 -40 12 40 12 -20 7v10" fill="none" stroke="#5547DC" stroke-width="5"/><rect x="64" y="106" width="50" height="42" rx="6" fill="#F9A36E" stroke="#A84A1C" stroke-width="3"/><path d="M160 184h160" stroke="#A08B6C" stroke-width="5"/><rect x="232" y="116" width="70" height="64" rx="7" fill="#F9A36E" stroke="#A84A1C" stroke-width="3"/>${B('oops', 152, 104, 84)}`),
    home: wrap(`<path d="M20 44h280" stroke="#FF793F" stroke-width="6"/>${[64, 148].map(x => `<path d="M${x} 44v46" stroke="#FF793F" stroke-width="5"/>`).join('')}<rect x="34" y="90" width="60" height="46" rx="9" fill="#fff" stroke="#5B6685" stroke-width="4"/><circle cx="56" cy="113" r="11" fill="#CFE0FF" stroke="#5B6685" stroke-width="3"/><path d="M80 104v18" stroke="#5B6685" stroke-width="4"/><path d="M128 90h42l-6 50h-30z" fill="#fff" stroke="#5B6685" stroke-width="4"/><path d="M170 100q18 2 12 24" fill="none" stroke="#5B6685" stroke-width="4"/><path d="M212 22l-20 34h18l-10 30 34 -42h-19l12 -22z" fill="#FFC83D" stroke="#B98300" stroke-width="3"/>${B('oops', 216, 88, 96)}`),
    em: wrap(`<path d="${dots(145, i => { const x = 14 + i * 2, l = 60 / (1 + i / 24); return (i ? 'L' : 'M') + x + ' ' + (70 + 30 * Math.sin(x * 6.283 / l)).toFixed(1); })}" fill="none" stroke="#5547DC" stroke-width="5"/>${['#E5352B', '#FF8A1F', '#E8D400', '#23A455', '#2F62F0', '#7A3FE0'].map((c, i) => `<rect x="${24 + i * 28}" y="132" width="28" height="34" fill="${c}"/>`).join('')}${B('happy', 212, 104, 90)}`),
    wave: old.rope, refract: old.light, fringe: old.slit.replace(/<rect x="224"[^>]*>/g, '').replace(/<\/svg>$/, '<text x="237" y="112" text-anchor="middle" font-size="34" font-weight="800" fill="#FFC83D">?</text></svg>'),
    heat: wrap(`<rect x="24" y="30" width="150" height="140" rx="16" fill="#FFF1E8" stroke="#7E88A8" stroke-width="5"/>${dots(11, i => { const x = 52 + (i % 4) * 31 + (i * 7) % 11, y = 58 + Math.floor(i / 4) * 40 + (i * 5) % 13, a = i * 2.1; return `<path d="M${x} ${y}l${(-18 * Math.cos(a)).toFixed(1)} ${(-18 * Math.sin(a)).toFixed(1)}" stroke="#A9BBF5" stroke-width="5"/><circle cx="${x}" cy="${y}" r="8" fill="#395FE9"/>`; })}<path d="M204 40a10 10 0 0 1 20 0v78a18 18 0 1 1 -20 0z" fill="#fff" stroke="#7E88A8" stroke-width="4"/><path d="M214 66v66" stroke="#E5412F" stroke-width="8"/><circle cx="214" cy="133" r="11" fill="#E5412F"/>${B('oops', 230, 100, 82)}`),
    eff: wrap(`<path d="M20 46h170v28H20z" fill="#FFB35C"/><path d="M20 74h76q34 0 34 38v44h-38v-40q0 -4 -6 -4H20z" fill="#C9CFE0"/><path d="M190 30l34 30 -34 30z" fill="#FFB35C"/><text x="111" y="190" text-anchor="middle" font-size="32" font-weight="800" fill="#C43D3D">?</text>${B('think', 206, 86, 98)}`),
    nuke: wrap(`${dots(10, i => { const a = i * 2.4, q = 28 * Math.sqrt((i + .3) / 10); return `<circle cx="${(82 + q * Math.cos(a)).toFixed(1)}" cy="${(84 + q * Math.sin(a)).toFixed(1)}" r="11" fill="${i % 2 ? '#B4BDD4' : '#FF793F'}" stroke="#fff" stroke-width="2.500"/><circle cx="${(176 + q * Math.cos(a + 1)).toFixed(1)}" cy="${(108 + q * Math.sin(a + 1)).toFixed(1)}" r="11" fill="${i % 2 ? '#FF793F' : '#B4BDD4'}" stroke="#fff" stroke-width="2.500"/>`; })}<path d="M129 96l8 -30 6 22 24 -14 -14 24 24 6 -26 8 10 24 -22 -14 -12 24 -6 -26 -26 8 16 -20 -24 -12z" fill="#FFC83D" opacity=".9"/>${B('wow', 224, 78, 94)}`),
    black: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round"><rect width="320" height="200" fill="#1D2147"/>${dots(24, i => `<circle cx="${(i * 7919) % 997 * .32}" cy="${(i * 10473) % 991 * .2}" r="1.300" fill="#fff" opacity=".6"/>`)}<circle cx="74" cy="76" r="44" fill="#FF6A3D" opacity=".25"/><circle cx="74" cy="76" r="30" fill="#FF6A3D"/><circle cx="172" cy="76" r="44" fill="#BFD6FF" opacity=".25"/><circle cx="172" cy="76" r="30" fill="#DCE8FF"/><path d="M24 178h190" stroke="#8D97B4" stroke-width="3"/><path d="M28 176C50 176 58 126 84 124S130 174 208 176" fill="none" stroke="#FFC83D" stroke-width="4"/>${B('think', 220, 88, 92)}</svg>`,
    matter: wrap(`<path d="M96 16v52M96 86v28M96 132v52" stroke="#20253C" stroke-width="9"/><circle cx="26" cy="100" r="9" fill="#395FE9"/><path d="M42 100h28" stroke="#A9BBF5" stroke-width="5" stroke-dasharray="2 9"/><rect x="156" y="14" width="66" height="172" rx="9" fill="#12152A"/><text x="189" y="120" text-anchor="middle" font-size="56" font-weight="800" fill="#FFC83D">?</text>${B('think', 228, 84, 88)}`),
    spectrum: wrap(`<rect x="20" y="146" width="188" height="36" rx="8" fill="#12152A"/><text x="114" y="175" text-anchor="middle" font-size="30" font-weight="800" fill="#FFC83D">?</text>}${[[120, 0], [78, 0], [54, 0], [38, 0]].map(q => `<path d="M34 ${q[0]}h140" stroke="#5B6685" stroke-width="4"/>`).join('')}<circle cx="90" cy="45" r="9" fill="#395FE9" stroke="#fff" stroke-width="3"/>${arrow(90, 56, 90, 74, '#FF793F', 5)}<path d="M112 66q6 -12 12 0t12 0 12 0 12 0" fill="none" stroke="#E5352B" stroke-width="4"/>${B('think', 214, 78, 98)}`),
    coulomb: wrap(`<path d="M96 104h128" stroke="#C9D2EE" stroke-width="3" stroke-dasharray="3 9"/>${ball(96, 104, 34, '#FF793F', '#B8431A', '+')}${ball(224, 104, 34, '#FF793F', '#B8431A', '+')}${arrow(60, 104, 16, 104, '#B23F12')}${arrow(260, 104, 304, 104, '#1F3AA8')}${B('oops', 130, 18, 60)}<path d="M96 162h128M96 154v16M224 154v16" stroke="#8D97B4" stroke-width="3"/>`),
    graph: wrap(`<rect x="40" y="20" width="250" height="110" rx="12" fill="#fff"/><path d="M58 34v82h216" fill="none" stroke="#5B6685" stroke-width="3"/><path d="M58 44L238 104" stroke="#5547DC" stroke-width="6"/><circle cx="238" cy="104" r="8" fill="#FF793F" stroke="#fff" stroke-width="3"/>
      <rect x="14" y="184" width="292" height="7" rx="3.500" fill="#C9D2EE"/>${[0, 1, 2].map(i => `<rect x="${40 + i * (52 - i * 9)}" y="162" width="42" height="12" rx="6" fill="#A9A1F2" opacity="${.3 + i * .15}"/>`).join('')}${B('think', 176, 116, 52)}<rect x="170" y="162" width="64" height="14" rx="7" fill="#5547DC"/><circle cx="184" cy="178" r="7" fill="#20253C"/><circle cx="220" cy="178" r="7" fill="#20253C"/>`),
    force: wrap(`<rect y="150" width="320" height="22" fill="#CFE4FF"/><path d="M0 150h320" stroke="#8DB6EE" stroke-width="4"/><rect x="104" y="116" width="112" height="16" rx="7" fill="#4133C4"/><circle cx="126" cy="140" r="10" fill="#20253C"/><circle cx="194" cy="140" r="10" fill="#20253C"/><rect x="112" y="80" width="38" height="34" rx="5" fill="#F9A36E" stroke="#A84A1C" stroke-width="2.500"/>${B('think', 150, 58, 62)}${arrow(219, 124, 290, 124, '#B23F12', 7)}${arrow(101, 124, 30, 124, '#1F3AA8', 7)}`),
    orbit: `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="320" height="200" fill="#1D2147"/>${Array.from({ length: 30 }, (_, i) => `<circle cx="${(i * 7919) % 997 * .32}" cy="${(i * 10473) % 991 * .2}" r="${i % 5 ? 1 : 1.800}" fill="#fff" opacity=".6"/>`).join('')}<ellipse cx="160" cy="104" rx="128" ry="74" fill="none" stroke="#A59BFF" stroke-width="3"/><circle cx="236" cy="104" r="30" fill="#FFC83D" opacity=".25"/><circle cx="236" cy="104" r="19" fill="#FFC83D"/>${B('wow', 22, 60, 58)}<path d="M96 32q-14 5 -26 13" fill="none" stroke="#7FE0C8" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 8"/></svg>`,
    induct: wrap(`${(() => { const h = i => 'M' + Array.from({ length: 13 }, (_, k) => { const t = i + k / 24, a = t * Math.PI * 2; return (182 + 21 * t + 4 * Math.sin(a)).toFixed(1) + ' ' + (78 + 44 * Math.cos(a)).toFixed(1); }).join('L'), q = [0, 1, 2, 3]; return q.map(i => `<path d="${h(i + .5)}" fill="none" stroke="#DDA07C" stroke-width="4.5"/>`).join('') + '<path d="M170 37H278A7 41 0 0 1 278 119H170" fill="rgba(226,233,250,.6)" stroke="#9FACCF" stroke-width="2"/><ellipse cx="170" cy="78" rx="7" ry="41" fill="#D5DEF3" stroke="#9FACCF" stroke-width="2"/>' + q.map(i => `<path d="${h(i)}" fill="none" stroke="#F07F45" stroke-width="6.5" stroke-linecap="round"/>`).join(''); })()}<rect x="46" y="60" width="50" height="36" rx="5" fill="#2F56D6"/><rect x="96" y="60" width="50" height="36" rx="5" fill="#D43A2B"/><text x="71" y="86" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">S</text><text x="121" y="86" text-anchor="middle" font-size="22" font-weight="800" fill="#fff">N</text>
      <path d="M182 122v66M266 122v66" stroke="#F07F45" stroke-width="6"/><path d="M186 190a40 40 0 0 1 80 0z" fill="#fff" stroke="#8993B0" stroke-width="3"/><text x="226" y="183" text-anchor="middle" font-size="28" font-weight="800" fill="#FF793F">?</text>${B('think', 24, 122, 72)}`),
    doppler: wrap(`${[18, 38, 58, 78, 98].map((r, i) => `<circle cx="${196 - i * 13}" cy="92" r="${r}" fill="none" stroke="#5547DC" stroke-width="3.500" opacity="${.85 - i * .14}"/>`).join('')}<rect x="0" y="126" width="320" height="8" fill="#D5DBEE"/><rect x="170" y="84" width="66" height="32" rx="7" fill="#fff" stroke="#7E88A8" stroke-width="2.500"/><rect x="216" y="90" width="14" height="13" rx="3" fill="#BBD6FF"/><path d="M190 92v16M182 100h16" stroke="#E5412F" stroke-width="5"/><rect x="194" y="75" width="15" height="9" rx="3" fill="#FF5A3D"/><circle cx="184" cy="119" r="8" fill="#20253C"/><circle cx="222" cy="119" r="8" fill="#20253C"/>${B('think', 118, 128, 70)}`),
    energy: wrap(`<path d="M14 40Q160 300 306 40V194H14z" fill="#DAD5FA"/><path d="M14 40Q160 300 306 40" fill="none" stroke="#5547DC" stroke-width="8"/><g transform="rotate(48 66 98)">${B('joy', 32, 28, 64)}<rect x="40" y="86" width="50" height="7" rx="3" fill="#20253C"/><circle cx="50" cy="96" r="5" fill="#FF793F"/><circle cx="80" cy="96" r="5" fill="#FF793F"/></g><rect x="136" y="44" width="18" height="70" rx="5" fill="#395FE9"/><rect x="162" y="84" width="18" height="30" rx="5" fill="#FF793F"/>`),
    photo: wrap(`<path d="M52 44L112 150H232z" fill="#8A3FFC" opacity=".14"/><g transform="rotate(45 52 44)"><rect x="14" y="28" width="46" height="32" rx="9" fill="#20253C"/><rect x="58" y="31" width="9" height="26" rx="4" fill="#8A3FFC"/></g>${[[94, 88], [122, 112]].map(p => `<path transform="translate(${p}) rotate(42)" d="M-15 0q4 -9 8 0t8 0 8 0 8 0" fill="none" stroke="#8A3FFC" stroke-width="4"/>`).join('')}<rect x="84" y="150" width="172" height="26" rx="7" fill="#A9B3CD" stroke="#7C87A8" stroke-width="2.500"/>${[[196, 96], [230, 62], [172, 70]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="10" fill="#395FE9" stroke="#fff" stroke-width="3"/><path d="M${p[0] - 4} ${p[1]}h8" stroke="#fff" stroke-width="3"/>`).join('')}${B('wow', 244, 96, 66)}`),
  };

  /** 密碼任務：火箭發射台。左邊八塊儀表板各藏一位數字（data-spot） */
  WL.room = () => {
    const Vs = WL.lessons.filter(l => l.vault);
    const I = [
      '<circle cx="-22" cy="0" r="15" fill="#FF793F"/><circle cx="24" cy="0" r="15" fill="#6FA8FF"/><path d="M-2 0h6" stroke="#fff" stroke-width="4"/>',
      '<path d="M-34 24V-24M-34 24H36" stroke="#C9C2F7" stroke-width="4"/><path d="M-34 24L30 -18" stroke="#FFC83D" stroke-width="6"/>',
      '<rect x="-20" y="-16" width="36" height="32" rx="6" fill="#F9A36E"/><path d="M20 0h20M32 -8l8 8 -8 8M-24 0h-12" stroke="#fff" stroke-width="5"/>',
      '<ellipse rx="38" ry="22" stroke="#A59BFF" stroke-width="4"/><circle cx="16" r="10" fill="#FFC83D"/><circle cx="-36" cy="-6" r="7" fill="#6FC0FF"/>',
      '<path d="M4 -22v44M16 -22v44M28 -22v44" stroke="#F07F45" stroke-width="7"/><rect x="-40" y="-11" width="20" height="22" fill="#6FA8FF"/><rect x="-20" y="-11" width="20" height="22" fill="#FF7A6B"/>',
      '<path d="M-26 22L0 -8L26 22M0 -8v30" stroke="#C9C2F7" stroke-width="5"/><path d="M-16 -22q16 -14 32 0M-8 -14q8 -7 16 0" stroke="#FFC83D" stroke-width="5"/>',
      '<rect x="-18" y="-24" width="36" height="48" rx="9" stroke="#fff" stroke-width="4"/><path d="M-14 4h28v12a5 5 0 0 1 -5 5h-18a5 5 0 0 1 -5 -5z" fill="#FF793F"/>',
      '<path d="M-34 14L-20 -18H20L34 14z" fill="#395FE9" stroke="#C9D8FF" stroke-width="3"/><path d="M0 -18V14M-27 -2H27" stroke="#C9D8FF" stroke-width="3"/>',
    ];
    const spot = i => { const x = 34 + (i % 4) * 124, y = 120 + Math.floor(i / 4) * 128, w = 112, h = 112; return `<g class="spot" data-spot="${i}" tabindex="0" role="button" aria-label="${Vs[i].vault.spot}"><rect class="plate" x="${x}" y="${y}" width="${w}" height="${h}" rx="16"/><rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="16"/><g transform="translate(${x + w / 2} ${y + h / 2 + 5})" fill="none">${I[i]}</g><g class="tag" transform="translate(${x + 17} ${y + 17})"><circle r="14"/><text y="5.500" text-anchor="middle">${i + 1}</text></g></g>`; };
    return `<svg class="room pad" viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
      <rect class="wall" width="800" height="520"/>${Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 173) % 800}" cy="${(i * 97) % 400}" r="${i % 4 ? 1.300 : 2.300}" fill="#fff" opacity=".55"/>`).join('')}<circle cx="96" cy="58" r="30" fill="#E9E6FC" opacity=".9"/><circle cx="86" cy="50" r="6" fill="#C9C2F7"/><circle cx="106" cy="66" r="4" fill="#C9C2F7"/>
      <path class="floor" d="M0 440Q400 404 800 440V520H0z"/><rect class="console" x="18" y="102" width="508" height="276" rx="26"/><path d="M90 378v52M454 378v52" stroke="#463D92" stroke-width="16"/>
      ${Vs.map((_, i) => spot(i)).join('')}
      <path d="M756 432V120M756 180h-46M756 270h-46M756 360h-46" stroke="#6B61BD" stroke-width="9"/><path d="M590 436h150" stroke="#6B61BD" stroke-width="14"/>
      <g class="rocket"><g class="flame"><path d="M632 418q32 96 64 0z" fill="#FF793F"/><path d="M646 418q18 58 36 0z" fill="#FFC83D"/></g><path d="M618 372l-28 50h40zM710 372l28 50h-40z" fill="#F07F45"/><path d="M664 108c44 44 54 112 50 176l-6 134h-88l-6 -134c-4 -64 6 -132 50 -176z" fill="#F4F3FF"/><path d="M664 108c44 44 54 112 50 176l-6 134h-30c18 -110 16 -230 -14 -310z" fill="#CFC9F6"/><path d="M664 108c18 18 31 41 39 66h-78c8 -25 21 -48 39 -66z" fill="#5547DC"/><circle cx="664" cy="252" r="37" fill="#1F1A4C" stroke="#A59BFF" stroke-width="8"/><g class="hero-b">${B('happy', 632, 219, 64)}</g><g class="hero-a">${B('joy', 632, 219, 64)}</g></g>
      <g class="smoke"><circle cx="604" cy="446" r="30"/><circle cx="664" cy="456" r="38"/><circle cx="724" cy="446" r="30"/></g></svg>`;
  };
})();
;
/* js/labs/scale.js */
/*
 * 單位與數量級。zoom：以 10 的次方放大縮小；order：對數尺上判斷數量級；unit：七個基本單位；pre：前綴詞階梯；tree：導出單位怎麼組出來；sum：三者的總整理。
 * 尺寸取常用的數量級：原子核 10⁻¹⁵、原子 10⁻¹⁰、細胞 10⁻⁵、硬幣 10⁻²、水宮鳥 10⁰、操場 10²、地球 10⁷、地球到太陽 10¹¹、銀河系 10²¹ 公尺。
 */
WL.labs.scale = () => {
  const { C, pen, clamp, sup } = WL; let t = 0, z = 0;
  const OBJ = [
    [-15, '原子核', (g, r) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, q = r * .62 * Math.sqrt(i / 12); pen.dot(g, q * Math.cos(a), q * Math.sin(a), r * .3, i % 2 ? '#FF793F' : '#9AA5C6', '#fff'); } }],
    [-10, '原子', (g, r) => { const G = g.createRadialGradient(0, 0, 0, 0, 0, r); G.addColorStop(0, 'rgba(57,95,233,.75)'); G.addColorStop(.6, 'rgba(57,95,233,.3)'); G.addColorStop(1, 'rgba(57,95,233,.05)'); pen.dot(g, 0, 0, r, G); pen.dot(g, 0, 0, Math.max(1.5, r * .02), '#FF793F'); }],
    [-5, '細胞', (g, r) => { g.beginPath(); for (let a = 0; a < 6.4; a += .2) { const q = r * (1 + .05 * Math.sin(a * 5 + t)); g.lineTo(q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.fillStyle = '#FFD9CC'; g.fill(); g.lineWidth = Math.max(1, r * .04); g.strokeStyle = '#F07F45'; g.stroke(); pen.dot(g, r * .15, -r * .1, r * .32, '#F2A183'); }],
    [-2, '硬幣', (g, r) => { pen.dot(g, 0, 0, r, '#D9A441'); g.beginPath(); g.arc(0, 0, r * .84, 0, 7); g.lineWidth = Math.max(1, r * .05); g.strokeStyle = '#9C7020'; g.stroke(); if (r > 20) pen.text(g, '1', 0, 0, { align: 'center', size: r, w: 800, color: '#9C7020', halo: false }); }],
    [0, '水宮鳥', (g, r) => WL.drawBird(g, 'happy', 0, r, r * 2.1)],
    [2, '操場', (g, r) => { g.beginPath(); g.roundRect(-r, -r * .55, r * 2, r * 1.1, r * .55); g.fillStyle = '#E98A5A'; g.fill(); g.beginPath(); g.roundRect(-r * .78, -r * .35, r * 1.56, r * .7, r * .35); g.fillStyle = '#7CC46B'; g.fill(); }],
    [7, '地球', (g, r) => { const G = g.createRadialGradient(-r * .3, -r * .3, r * .1, 0, 0, r); G.addColorStop(0, '#BFE4FF'); G.addColorStop(.5, '#4C9BFF'); G.addColorStop(1, '#1B3F9E'); pen.dot(g, 0, 0, r, G); }],
    [11, '地球到太陽的距離', (g, r) => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = 2.5; g.strokeStyle = '#8D97B4'; g.stroke(); pen.dot(g, 0, 0, Math.max(3, r * .06), '#FFC83D'); pen.dot(g, r * Math.cos(t * .5), r * Math.sin(t * .5), Math.max(2, r * .03), '#395FE9'); }],
    [21, '銀河系', (g, r) => { for (let i = 0; i < 160; i++) { const a = i / 13 + (i % 2) * Math.PI + t * .1, q = r * Math.sqrt(i / 160); pen.dot(g, q * Math.cos(a), q * .5 * Math.sin(a), Math.max(1, r * .018), i % 3 ? '#8E84F2' : '#F0A43C'); } pen.dot(g, 0, 0, r * .12, '#FFC83D'); }],
  ];
  const BASE = [['長度', 'm'], ['質量', 'kg'], ['時間', 's'], ['電流', 'A'], ['溫度', 'K'], ['物質量', 'mol'], ['光強度', 'cd']];
  // 前綴詞：次方 → [符號, 讀法, 例子的單位, 完整數字, 生活例子]
  const PRE = { 9: ['G', '吉', 'Hz', '1000000000', 'Wi-Fi 的頻率約 2.4 GHz'], 6: ['M', '百萬', 'Hz', '1000000', 'FM 廣播約 100 MHz'], 3: ['k', '千', 'm', '1000', '走路 15 分鐘約 1 km'], 0: ['', '沒有前綴', 'm', '1', '水宮鳥高約 1 m'], [-3]: ['m', '毫', 'm', '0.001', '硬幣厚度約 2 mm'], [-6]: ['μ', '微', 'm', '0.000001', '細胞約 10 μm'], [-9]: ['n', '奈', 'm', '0.000000001', '可見光波長約 400–700 nm'] };
  const DER = [['N', '牛頓', '力', '質量 × 加速度', 'kg·m/s²'], ['J', '焦耳', '功、能量', '力 × 距離', 'kg·m²/s²', 'jw'], ['W', '瓦特', '功率', '功 ÷ 時間', 'kg·m²/s³', 'jw'], ['C', '庫侖', '電量', '電流 × 時間', 'A·s', 'el'], ['V', '伏特', '電壓', '能量 ÷ 電量', 'J/C', 'el']];
  /** 10 的次方：指數另外畫大一點，手機上才分得出 6 和 9。x 是整組的中心（center）或右緣（right） */
  const pow = (g, k, x, y, o, tail) => {
    const z = o.size, a = (o.pre || '') + '10', b = (k < 0 ? '−' : '') + Math.abs(k), c = tail || '', wd = (s, q) => { g.font = `${o.w || 700} ${q}px ${WL.FONT}`; return g.measureText(s).width; }, w1 = wd(a, z), w2 = wd(b, z * .74), w3 = wd(c, z), all = w1 + w2 + w3 + 1, x0 = o.align === 'right' ? x - all : x - all / 2, q = Object.assign({}, o, { align: 'left' });
    pen.text(g, a, x0, y, q); pen.text(g, b, x0 + w1 + 1, y - z * .34, Object.assign({}, q, { size: z * .74 })); if (c) pen.text(g, c, x0 + w1 + w2 + 1, y, q);
  };
  const lab = WL.lab({
    note: '圖中的框每調 1 格，寬度就差 10 倍。物體大小只取數量級，不是精確數值。',
    p: { mode: 'zoom', n: 0, a: 2, pf: 0 }, pre: v => PRE[v],
    controls: [
      { key: 'n', type: 'range', label: '框的寬度是 10 的幾次方公尺', min: -15, max: 21, step: 1, color: C.brand, fmt: v => '10' + sup(v) + ' m' },
      { key: 'a', type: 'range', label: '前面的數字 a', min: 1, max: 9.9, step: .1, color: C.orange, teach: true },
      { key: 'pf', type: 'range', label: '前綴詞', min: -9, max: 9, step: 3, color: C.brand, fmt: v => `${PRE[v][0] || '（無）'} = 10${sup(v)}` },
      { key: 'mode', type: 'seg', label: '實驗台', options: [['zoom', '放大縮小'], ['order', '數量級'], ['unit', '基本單位'], ['pre', '前綴詞'], ['tree', '導出單位'], ['sum', '總整理']] },
    ],
    reset() { z = lab.p.n; }, z: () => z,
    near: () => OBJ.find(o => o[0] === lab.p.n),
    update(dt) { t += dt; z += clamp(lab.p.n - z, -dt * 7, dt * 7); if (Math.abs(lab.p.n - z) < .01) z = lab.p.n; },
    draw(g, W, H) {
      if (lab.p.mode === 'order') return lab.order(g, W, H); if (lab.p.mode === 'unit') return lab.unit(g, W, H); if (['cmp', 'pre', 'tree', 'sum'].includes(lab.p.mode)) return lab[lab.p.mode === 'pre' ? 'ladder' : lab.p.mode](g, W, H);
      const s = W < 520, cx = W / 2, cy = H * (s ? .57 : .53), R = Math.min(W * .3, H * (s ? .26 : .3));
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip();
      [...OBJ].reverse().forEach(([e, name, f]) => { const r = R * Math.pow(10, e - z) * .95; if (r < 2 || r > W * 6) return; g.save(); g.translate(cx, cy); g.globalAlpha = clamp(1.5 - Math.log10(r / R) * 1.8, 0, 1); f(g, r); g.restore(); });
      g.restore();
      g.setLineDash([7, 7]); g.strokeStyle = C.brand; g.lineWidth = 2.5; g.strokeRect(cx - R, cy - R, R * 2, R * 2); g.setLineDash([]);
      pen.dim(g, cx - R, cy + R + 20, cx + R, cy + R + 20, `框的寬度 10${sup(Math.round(z))} 公尺`, C.brand, { side: 18 });
      const o = lab.near(); if (o && lab.on('name') && z === lab.p.n) pen.pill(g, o[1], cx, cy - R - 20, C.orange, C.ink, 16);
      if (!s) { const x = W - 46, y0 = H * .2, y1 = H * .88; pen.line(g, x, y0, x, y1, '#C9D2EE', 4); for (let e = -15; e <= 21; e += 6) pen.text(g, '10' + sup(e), x - 12, y1 - (e + 15) / 36 * (y1 - y0), { align: 'right', size: 13, color: C.muted }); pen.dot(g, x, y1 - (z + 15) / 36 * (y1 - y0), 8, C.brand, '#fff'); }
    },
    /** 原子和原子核並排，中間一次一次除以 10 */
    cmp(g, W, H) {
      const s = W < 520, y = H * .36, r = Math.min(W * .15, H * .2), xa = W * .2, xb = W * .8, y2 = H * .76, x0 = W * .09, x1 = W * .91, u = (x1 - x0) / 5;
      const at = (i, x, q) => { g.save(); g.translate(x, y); OBJ[i][2](g, q); g.restore(); }; at(1, xa, r); at(0, xb, r * .8);
      pen.text(g, '原子', xa, y - r - 18, { align: 'center', size: 17, w: 800 }); pen.text(g, '原子核（放大來看）', xb, y - r - 18, { align: 'center', size: s ? 13 : 17, w: 800 });
      const d = lab.on('done'); pen.text(g, d ? '差 100000 倍' : '差幾倍？', W / 2, y, { align: 'center', size: s ? 16 : 22, w: 800, color: '#B23F12' });
      for (let i = 0; i <= 5; i++) { const x = x0 + i * u; pen.dot(g, x, y2, 8, i === 0 || i === 5 ? C.orange : C.brand, '#fff'); pen.text(g, '10' + sup(-10 - i), x, y2 + 26, { align: 'center', size: s ? 13 : 16, w: 700 }); if (i < 5) { pen.arrow(g, x + 12, y2, x + u - 12, y2, '#A9A1F2', 4); pen.text(g, '÷10', x + u / 2, y2 - 18, { align: 'center', size: s ? 13 : 15, w: 700, color: C.brand }); } }
      pen.text(g, '原子', x0, y2 + 48, { align: 'center', size: 13, color: C.muted }); pen.text(g, '原子核', x1, y2 + 48, { align: 'center', size: 13, color: C.muted });
    },
    order(g, W, H) {
      const x0 = W * .1, x1 = W * .9, y = H * .56, X = v => x0 + Math.log10(v) * (x1 - x0), a = lab.p.a, up = a >= Math.sqrt(10);
      if (lab.on('side')) { g.fillStyle = 'rgba(57,95,233,.12)'; g.fillRect(x0, y - 60, X(Math.sqrt(10)) - x0, 60); g.fillStyle = 'rgba(255,121,63,.16)'; g.fillRect(X(Math.sqrt(10)), y - 60, x1 - X(Math.sqrt(10)), 60); }
      pen.line(g, x0, y, x1, y, '#5B6685', 4); for (let v = 1; v <= 10; v++) { pen.line(g, X(v), y, X(v), y + 10, '#5B6685', 2.5); pen.text(g, v + '', X(v), y + 25, { align: 'center', size: 14, w: v === 1 || v === 10 ? 800 : 600 }); }
      if (lab.on('mid')) { const m = X(Math.sqrt(10)); pen.line(g, m, y - 74, m, y + 44, '#C43D3D', 2.5, [5, 5]); pen.text(g, '正中間 3.16', m, y + 58, { align: 'center', size: 14, w: 700, color: '#C43D3D' }); }
      pen.dot(g, X(a), y, 11, C.orange, '#fff'); pen.text(g, `${a.toFixed(1)} × 10⁸`, X(a), y - 28, { align: 'center', size: 18, w: 800 });
      if (lab.on('side')) pen.pill(g, `比較靠近 ${up ? '10⁹' : '10⁸'}`, W / 2, H * .3, up ? C.orange : C.blue, up ? C.ink : '#fff', 17);
      pen.text(g, '10⁸', x0, y + 48, { align: 'center', size: 15, w: 700, color: C.muted }); pen.text(g, '10⁹', x1, y + 48, { align: 'center', size: 15, w: 700, color: C.muted });
    },
    unit(g, W, H) {
      const s = W < 520, n = s ? 4 : 7, w = Math.min(92, (W - 40) / n - 8), h = s ? 62 : 74, x0 = (W - n * (w + 8) + 8) / 2, y0 = s ? 90 : H * .24;
      pen.text(g, '七個基本單位', W / 2, y0 - 18, { align: 'center', size: 15, w: 700, color: C.muted });
      BASE.forEach(([a, b], i) => { const x = x0 + (i % n) * (w + 8), y = y0 + Math.floor(i / n) * (h + 8), hot = i < 3 && lab.on('hot') || i === 1 && lab.on('kg'); g.beginPath(); g.roundRect(x, y, w, h, 14); g.fillStyle = hot ? '#FFF1E8' : '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = hot ? C.orange : C.line; g.stroke(); pen.text(g, b, x + w / 2, y + (s ? 23 : 28), { align: 'center', size: 21, w: 800, halo: false, color: hot ? '#B23F12' : C.brand }); pen.text(g, a, x + w / 2, y + (s ? 46 : 55), { align: 'center', size: 13, halo: false, color: C.muted }); });
      if (lab.see && lab.on('kg')) { const y = H * (s ? .76 : .7), x = W * .28, w2 = s ? 54 : 74, h2 = s ? 60 : 78, nw = lab.on('h'); const M = g.createLinearGradient(x - w2 / 2, 0, x + w2 / 2, 0); M.addColorStop(0, '#8993B0'); M.addColorStop(.4, '#F3F5FA'); M.addColorStop(1, '#7E88A8'); g.fillStyle = M; g.beginPath(); g.roundRect(x - w2 / 2, y - h2 / 2, w2, h2, 6); g.fill(); g.lineWidth = 2; g.strokeStyle = '#5B6685'; g.stroke();
        pen.text(g, '以前：一塊金屬', x, y + h2 / 2 + 20, { align: 'center', size: 14, w: 700, color: C.muted }); pen.arrow(g, W * .42, y, W * .56, y, C.brand, 6); g.beginPath(); g.roundRect(W * .72 - 62, y - h2 / 2, 124, h2, 16); g.fillStyle = nw ? '#FFF1E8' : '#fff'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = nw ? C.orange : C.line; g.stroke(); pen.text(g, nw ? 'h' : '？', W * .72, y, { align: 'center', size: 34, w: 800, color: '#B23F12', halo: false }); pen.text(g, nw ? '現在：普朗克常數' : '現在', W * .72, y + h2 / 2 + 20, { align: 'center', size: 14, w: 700, color: C.muted }); }
      if (lab.on('der')) { const y = s ? H * .74 : H * .68; pen.text(g, '1 牛頓（N）', W / 2, y - 26, { align: 'center', size: 17, w: 700 }); pen.pill(g, 'kg × m ÷ s²', W / 2, y + 12, C.orange, C.ink, 20); }
    },
    /** 前綴詞階梯：每一階差 1000 倍 */
    ladder(g, W, H) {
      const s = W < 520, K = [9, 6, 3, 0, -3, -6, -9], y0 = s ? 66 : 74, h = (H - y0 - 16) / 7, x0 = s ? 12 : W * .06, w = s ? W * .4 : W * .36, cur = lab.p.pf;
      K.forEach((k, i) => { const [m, name] = PRE[k], y = y0 + i * h, on = k === cur; g.beginPath(); g.roundRect(x0, y + 3, w, h - 6, 12); g.fillStyle = on ? C.brand : '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = on ? C.brand : C.line; g.stroke(); const c = on ? '#fff' : C.ink;
        pen.text(g, m || '1', x0 + (s ? 20 : 34), y + h / 2, { align: 'center', size: s ? 19 : 25, w: 800, color: on ? '#fff' : C.brand, halo: false }); pen.text(g, name, x0 + (s ? 38 : 66), y + h / 2, { size: s ? 12 : 16, w: 700, color: c, halo: false }); pow(g, k, x0 + w - (s ? 8 : 18), y + h / 2 + 2, { align: 'right', size: s ? 14 : 19, w: 700, color: c, halo: false }); });
      if (lab.on('step')) for (let i = 0; i < 6; i++) { const y = y0 + (i + 1) * h, x = x0 + w + (s ? 9 : 16); g.beginPath(); g.moveTo(x, y + h * .32); g.quadraticCurveTo(x + (s ? 14 : 22), y, x, y - h * .32); g.strokeStyle = C.orange; g.lineWidth = 2.5; g.stroke(); if (!s) pen.text(g, '× 1000', x + 18, y, { size: 13, w: 700, color: '#B23F12' }); }
      const [m, name, u, full, ex] = PRE[cur], cx = s ? W * .73 : W * .75, cy = H * .5, big = s ? 30 : 46;
      pen.text(g, `1 ${m}${u}`, cx, cy - (s ? 62 : 84), { align: 'center', size: big, w: 800, color: C.brand }); pow(g, cur, cx, cy - (s ? 22 : 28), { align: 'center', size: s ? 21 : 30, w: 700, pre: '= ' }, ' ' + u); pen.text(g, `= ${full} ${u}`, cx, cy + (s ? 10 : 14), { align: 'center', size: s ? (full.length > 9 ? 13 : 16) : 20, w: 600, color: C.muted });
      const E = s && ex.length > 10 ? [ex.slice(0, ex.indexOf('約') + 1), ex.slice(ex.indexOf('約') + 1).trim()] : [ex]; E.forEach((q, i) => pen.text(g, q, cx, cy + (s ? 48 : 66) + i * 21, { align: 'center', size: s ? 13 : 17, w: 700, color: '#B23F12' }));
      if (u === 'Hz') pen.text(g, 'Hz（赫）是每秒幾次', cx, cy + (s ? 94 : 98), { align: 'center', size: s ? 12 : 14, color: C.muted });
    },
    /** 導出單位：上面是要用到的基本單位，下面一列一列組出來 */
    tree(g, W, H) {
      const s = W < 520, R = DER.filter(d => d[5] !== 'el' || lab.on('elq')), y0 = s ? 66 : 78, h = Math.min(s ? 60 : 82, (H - y0 - 14) / R.length), x0 = s ? 10 : W * .06, w = W - x0 * 2;
      R.forEach(([m, name, q, how, base, key], i) => { const y = y0 + i * h, open = !key || lab.on(key), cy = y + h / 2; g.beginPath(); g.roundRect(x0, y + 4, w, h - 8, 14); g.fillStyle = open ? '#fff' : 'rgba(255,255,255,.55)'; g.fill(); g.lineWidth = 2; g.strokeStyle = open ? C.orange : C.line; g.stroke();
        pen.text(g, m, x0 + (s ? 20 : 38), cy, { align: 'center', size: s ? 22 : 30, w: 800, color: '#B23F12', halo: false }); pen.text(g, name, x0 + (s ? 38 : 72), cy - (s ? 9 : 11), { size: s ? 13 : 17, w: 800, halo: false }); pen.text(g, q, x0 + (s ? 38 : 72), cy + (s ? 9 : 13), { size: s ? 11.5 : 14, color: C.muted, halo: false });
        pen.text(g, how, x0 + w * (s ? .47 : .47), cy, { align: 'center', size: s ? 12.5 : 17, w: 700, halo: false }); pen.pill(g, open ? base : '？', x0 + w * (s ? .82 : .81), cy, open ? C.orange : '#E3E7F1', C.ink, s ? 13 : 18); });
    },
    /** 一眼看完：基本單位、前綴詞、導出單位 */
    sum(g, W, H) {
      const s = W < 520, y0 = s ? 62 : 72, pad = s ? 6 : 14, cw = (W - pad * 4) / 3, hh = s ? 30 : 42, D = [['基本單位', '七塊積木', C.brand, BASE.map(b => [b[1], b[0]])], ['前綴詞', '換成 10 的次方', '#1E7F5C', [9, 6, 3, -3, -6, -9].map(k => [PRE[k][0], k])], ['導出單位', '用積木組出來', '#B23F12', DER.map(d => [d[0], d[4]])]];
      D.forEach(([t, sub, col, rows], i) => { const x = pad + i * (cw + pad), h = H - y0 - (s ? 8 : 16), rh = (h - hh - 10) / 7; g.beginPath(); g.roundRect(x, y0, cw, h, 16); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip(); g.fillStyle = col; g.fillRect(x, y0, cw, hh); g.restore(); g.beginPath(); g.roundRect(x, y0, cw, h, 16); g.lineWidth = 2; g.strokeStyle = col; g.stroke();
        pen.text(g, t, x + cw / 2, y0 + hh / 2 + 1, { align: 'center', size: s ? 14 : 19, w: 800, color: '#fff', halo: false });
        rows.forEach(([a, b], k) => { const y = y0 + hh + 6 + rh * (k + .5) * (7 / rows.length); pen.text(g, a, x + cw * (s ? .2 : .24), y, { align: 'center', size: s ? 16 : 23, w: 800, color: col, halo: false }); if (i === 1) pow(g, b, x + cw * .64, y + 2, { size: s ? 16 : 22, w: 600, halo: false }); else pen.text(g, b, x + cw * (s ? .66 : .64), y, { align: 'center', size: s ? 12 : 17, w: 600, halo: false }); }); });
    },
    readouts: () => lab.p.mode === 'zoom' ? [['框的寬度', '10' + sup(lab.p.n) + ' m', C.brand, 'nR'], ['差不多大的東西', (lab.near() || [0, '—'])[1], '#C2491A', 'oR']] : [],
    describe: () => lab.p.mode === 'zoom' ? `框的寬度是 10 的 ${lab.p.n} 次方公尺${lab.near() ? '，差不多是' + lab.near()[1] : ''}。` : lab.p.mode === 'order' ? `數字 ${lab.p.a} 乘以 10 的 8 次方，在對數尺上的位置。` : lab.p.mode === 'pre' ? `前綴詞 ${PRE[lab.p.pf][0] || '（無）'}，代表 10 的 ${lab.p.pf} 次方。` : lab.p.mode === 'tree' ? '導出單位：牛頓、焦耳、瓦特、庫侖、伏特，各由哪些單位組成。' : lab.p.mode === 'sum' ? '單位總整理：七個基本單位、六個前綴詞、五個導出單位。' : '七個國際單位制的基本單位。',
  });
  return lab;
};
;
/* js/labs/atom.js */
/*
 * 原子結構。tube：陰極射線通過帶電板；shot：α 粒子打金原子；layer：物質的層次。
 * 模型：core 用庫侖斥力積分 α 粒子的路徑；cake（正電平均散開）幾乎不偏折。原子核畫得比實際大很多。
 */
WL.labs.atom = () => {
  const { C, pen, clamp } = WL; let t = 0, P = [], next = 0, pass = 0, back = 0, ang = null, L = 0, B = 0, bend = 0;
  // α 粒子的高度和時間都是隨機的。每 26 顆把整個原子各處都打過一次（順序打散），正中央不會一直輪不到。
  const N = 26; let bag = []; const aimAt = () => { if (!bag.length) { bag = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return (bag.pop() + .5 + (Math.random() - .5) * .5) / N * 2 - 1; };
  const lab = WL.lab({
    note: '真正的原子核比畫面小很多：如果原子像操場，原子核只有一顆彈珠大。',
    p: { mode: 'shot', model: 'core', plate: 1, mat: 'cu', aim: null, lv: 0 },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['tube', '陰極射線'], ['shot', '打金箔'], ['layer', '往裡面看']] },
      { key: 'plate', type: 'seg', label: '上面那塊板子帶', options: [[1, '正電'], [0, '不帶電'], [-1, '負電']] },
      { key: 'mat', type: 'seg', label: '陰極用的金屬', options: [['cu', '銅'], ['al', '鋁'], ['fe', '鐵']] },
      { key: 'model', type: 'seg', label: '假設原子長這樣', options: [['cake', '正電平均散開'], ['core', '正電集中在中心']] },
      { key: 'aim', type: 'range', label: '瞄準的高度', min: -1, max: 1, step: .05, teach: true, fmt: v => v == null ? '' : Math.abs(v) < .01 ? '正中心' : (v > 0 ? '偏高 ' : '偏低 ') + Math.abs(v).toFixed(2) },
      { key: 'lv', type: 'range', label: '放大的層次', min: 0, max: 3, step: 1, color: C.orange, fmt: v => ['物質', '原子', '原子核', '質子和中子'][v] },
    ],
    pass: () => pass, back: () => back, ang: () => ang, bend: () => bend,
    reset() { P = []; next = 0; pass = 0; back = 0; ang = null; L = lab.p.lv; bend = 0; }, onParam(q) { if (q.includes('model') || q.includes('aim') || q.includes('mode')) lab.reset(); },
    update(dt) {
      t += dt; L += clamp(lab.p.lv - L, -dt * 2, dt * 2); bend += (lab.p.plate - bend) * Math.min(1, dt * 4); if (lab.p.mode !== 'shot') return;
      next -= dt; if (next <= 0) { next += lab.p.aim == null ? .22 * Math.min(3, -Math.log(1 - Math.random())) / .95 : .8; P.push({ x: -2, y: lab.p.aim == null ? aimAt() : lab.p.aim, vx: 2.6, vy: 0, tr: [] }); }
      P.forEach(q => { for (let i = 0; i < 8; i++) { const h = dt / 8, r2 = q.x * q.x + q.y * q.y, r = Math.sqrt(r2) || 1e-3; let a = lab.p.model === 'core' ? .42 / Math.max(r2, .002) : .05 * Math.min(r, 1 / Math.max(r2, 1)); q.vx += a * q.x / r * h; q.vy += a * q.y / r * h; q.x += q.vx * h; q.y += q.vy * h; } q.tr.push([q.x, q.y]); if (q.tr.length > 90) q.tr.shift(); });
      P = P.filter(q => { if (Math.abs(q.x) < 2.1 && Math.abs(q.y) < 1.7) return true; const a = Math.abs(Math.atan2(q.vy, q.vx)) * 180 / Math.PI; ang = a; a > 90 ? back++ : pass++; return false; });
    },
    draw(g, W, H) {
      if (lab.p.mode === 'tube') return lab.tube(g, W, H); if (lab.p.mode === 'layer') return lab.layer(g, W, H);
      const s = W < 520, cx = W * .5, cy = H * .54, R = Math.min(W * .23, H * .33), X = v => cx + v * R, Y = v => cy - v * R, core = lab.p.model === 'core';
      const G = g.createRadialGradient(cx, cy, 0, cx, cy, R); G.addColorStop(0, core ? 'rgba(120,140,230,.20)' : 'rgba(255,150,90,.42)'); G.addColorStop(1, core ? 'rgba(120,140,230,.10)' : 'rgba(255,150,90,.30)'); pen.dot(g, cx, cy, R, G); g.setLineDash([5, 6]); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#9AA5C6'; g.lineWidth = 2; g.stroke(); g.setLineDash([]);
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + t * (core ? .6 : 0), q = R * (.35 + .6 * ((i * 5) % 9) / 9); pen.dot(g, cx + q * Math.cos(a), cy + q * Math.sin(a), 5, C.blue, '#fff'); }
      if (core && lab.on('core')) { pen.dot(g, cx, cy, 9, C.orange, '#fff'); if (lab.on('lbl')) pen.text(g, '原子核（帶正電）', cx, cy + 24, { align: 'center', size: 13, w: 700, color: '#B23F12' }); }
      P.forEach(q => { g.beginPath(); q.tr.forEach(([a, b], i) => i ? g.lineTo(X(a), Y(b)) : g.moveTo(X(a), Y(b))); g.strokeStyle = 'rgba(255,150,40,.75)'; g.lineWidth = 2.6; g.stroke(); pen.dot(g, X(q.x), Y(q.y), 6, '#FFB23E', '#8A4B00'); });
      pen.text(g, s ? 'α 粒子 →' : 'α 粒子（帶正電）→', 14, cy - R - 12, { size: 14, w: 700, color: '#8A4B00' }); pen.text(g, '一個金原子', cx, cy + R + 18, { align: 'center', size: 14, w: 700, color: C.muted });
      if (lab.on('cnt')) { pen.pill(g, `穿過去 ${pass}`, W - 78, H * .28, '#fff', C.ink, 15); pen.pill(g, `彈回來 ${back}`, W - 78, H * .28 + 38, back ? C.orange : '#fff', C.ink, 15); }
      if (lab.on('ang') && ang != null) pen.pill(g, `偏轉 ${ang.toFixed(0)}°`, cx, 88, C.brand, '#fff', 15);
    },
    tube(g, W, H) {
      const cy = H * .54, x0 = W * .1, a = W * .34, b = W * .66, x1 = W * .92, gap = H * .13, col = { cu: '#D98148', al: '#C9D0DE', fe: '#8A93A8' }[lab.p.mat], q = bend * H * .2;
      g.beginPath(); g.roundRect(W * .05, cy - H * .3, W * .9, H * .6, 60); g.fillStyle = 'rgba(255,255,255,.75)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#B9C3E2'; g.stroke();
      g.fillStyle = col; g.beginPath(); g.roundRect(x0 - 12, cy - 30, 18, 60, 5); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 2; g.stroke(); pen.text(g, '陰極（' + { cu: '銅', al: '鋁', fe: '鐵' }[lab.p.mat] + '）', x0, cy + 48, { align: 'center', size: 13, w: 700 });
      const pl = (y, v) => { g.fillStyle = v > 0 ? C.orange : v < 0 ? C.blue : '#B9C3E2'; g.beginPath(); g.roundRect(a, y - 7, b - a, 14, 5); g.fill(); if (v) for (let x = a + 18; x < b - 6; x += 28) pen.text(g, v > 0 ? '+' : '−', x, y, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); };
      pl(cy - gap, lab.p.plate); pl(cy + gap, -lab.p.plate);
      const Y = x => x < a ? cy : x < b ? cy - q * .42 * Math.pow((x - a) / (b - a), 2) : cy - q * .42 - q * .84 * (x - b) / (b - a);
      g.beginPath(); for (let x = x0 + 8; x <= x1; x += 4) x > x0 + 8 ? g.lineTo(x, Y(x)) : g.moveTo(x, Y(x)); g.strokeStyle = '#2FBF9A'; g.lineWidth = 7; g.globalAlpha = .3; g.stroke(); g.globalAlpha = 1; g.lineWidth = 3; g.stroke();
      for (let i = 0; i < 7; i++) { const x = x0 + 8 + ((t * 170 + i * 110) % (x1 - x0 - 8)); pen.dot(g, x, Y(x), 6, C.blue, '#fff'); if (lab.on('neg')) pen.text(g, '−', x, Y(x), { align: 'center', size: 12, w: 800, color: '#fff', halo: false }); }
      pen.line(g, x1, cy - H * .2, x1, cy + H * .2, '#7E88A8', 5); pen.dot(g, x1, Y(x1), 10, 'rgba(47,191,154,.85)', '#fff');
    },
    layer(g, W, H) {
      const cx = W / 2, cy = H * .53, R = Math.min(W * .3, H * .3), l = Math.round(L);
      if (l === 0) { for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) pen.dot(g, cx - R * 1.3 + j * R * .325 + (i % 2) * R * .16, cy - R * .75 + i * R * .29, R * .15, '#E0B04A', '#9C7020'); }
      if (l === 1) { pen.dot(g, cx, cy, R, 'rgba(57,95,233,.12)'); [1, .72].forEach((q, i) => { g.beginPath(); g.ellipse(cx, cy, R * q, R * q * .4, i ? .9 : -.5, 0, 7); g.strokeStyle = '#A9B6E6'; g.lineWidth = 2; g.stroke(); const a = t * (1.5 + i), u = R * q * Math.cos(a), v = R * q * .4 * Math.sin(a), h = i ? .9 : -.5; pen.dot(g, cx + u * Math.cos(h) - v * Math.sin(h), cy + u * Math.sin(h) + v * Math.cos(h), 9, C.blue, '#fff'); }); pen.dot(g, cx, cy, 12, C.orange, '#fff'); if (lab.on('lbl')) { pen.text(g, '原子核', cx, cy + 28, { align: 'center', size: 14, w: 700, color: '#B23F12' }); pen.text(g, '電子', cx + R * .95, cy - R * .6, { align: 'center', size: 14, w: 700, color: C.blue }); } }
      if (l === 2) for (let i = 0; i < 14; i++) { const a = i * 2.4, q = R * .72 * Math.sqrt(i / 14); pen.dot(g, cx + q * Math.cos(a) + Math.sin(t * 7 + i) * 1.5, cy + q * Math.sin(a), R * .24, i % 2 ? C.orange : '#9AA5C6', '#fff'); if (i % 2) pen.text(g, '+', cx + q * Math.cos(a), cy + q * Math.sin(a), { align: 'center', size: R * .22, w: 800, color: '#fff', halo: false }); }
      if (l === 2 && lab.on('lbl')) { pen.text(g, '橘色：質子（帶正電）', cx, cy + R + 20, { align: 'center', size: 14, w: 700, color: '#B23F12' }); pen.text(g, '灰色：中子（不帶電）', cx, cy + R + 42, { align: 'center', size: 14, w: 700, color: C.muted }); }
      if (l === 3 && lab.on('lbl')) { pen.text(g, '紫色：上夸克', cx - 12, cy + R + 36, { align: 'right', size: 14, w: 700, color: '#6E3BE8' }); pen.text(g, '綠色：下夸克', cx + 12, cy + R + 36, { size: 14, w: 700, color: '#1B7F57' }); }
      if (l === 3) [[-1, '質子', C.orange, ['上', '上', '下']], [1, '中子', '#9AA5C6', ['上', '下', '下']]].forEach(([d, n, c, qk]) => { const x = cx + d * R * .85, r = R * .66; pen.dot(g, x, cy, r, c + '33', c); if (lab.on('quark')) qk.forEach((u, i) => { const a = i * 2.094 + t * .8; pen.dot(g, x + r * .48 * Math.cos(a), cy + r * .48 * Math.sin(a), r * .27, u === '上' ? '#8A5CF0' : '#2FAE7A', '#fff'); }); pen.text(g, n, x, cy + r + 20, { align: 'center', size: 15, w: 700 }); });
      pen.pill(g, ['一塊金屬', '一個原子', '原子核', '質子和中子'][l], cx, 90, C.brand, '#fff', 16);
    },
    describe: () => lab.p.mode === 'tube' ? `陰極射線往${lab.p.plate > 0 ? '上' : lab.p.plate < 0 ? '下' : '前直走'}偏。` : lab.p.mode === 'layer' ? '往原子內部放大。' : `穿過去 ${pass} 顆，彈回來 ${back} 顆。`,
  });
  return lab;
};
;
/* js/labs/forces.js */
/*
 * 四種基本交互作用。nuc：關掉強力看原子核；pair：兩個質子的靜電斥力與強力；beta：中子衰變；touch：接觸力的真相；sky：重力。
 * 模型：強力只在約 2 × 10⁻¹⁵ 公尺以內作用，大小用示意值；靜電力和距離平方成反比。
 */
WL.labs.forces = () => {
  const { C, pen, clamp } = WL; let t = 0, k = 0, bt = null;
  const FE = r => 9 / r / r, FS = r => r < 2.05 ? 26 / r : 0;
  const lab = WL.lab({
    note: '距離以 10⁻¹⁵ 公尺為單位。箭頭只表示方向和大概的大小。',
    p: { mode: 'nuc', strong: true, r: 6 },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['nuc', '原子核'], ['pair', '兩個質子'], ['beta', '衰變'], ['touch', '接觸'], ['sky', '天體']] },
      { key: 'strong', type: 'toggle', label: '強力' },
      { key: 'r', type: 'range', label: '兩個質子的距離', min: 1, max: 8, step: .5, color: C.blue, fmt: v => v.toFixed(1) + ' × 10⁻¹⁵ m' },
      { key: 'go', type: 'button', label: '讓中子衰變', act: l => l.go() },
    ],
    go() { bt = 0; lab.p.mode = 'beta'; }, blown: () => k, net: () => FS(lab.p.r) - FE(lab.p.r), done: () => bt != null && bt > 2,
    reset() { k = 0; bt = null; }, onParam(q) { if (q.includes('mode')) bt = null; },
    update(dt) { t += dt; k = lab.p.strong ? Math.max(0, k - dt * 1.5) : Math.min(3, k + dt * .9); if (bt != null) bt += dt; },
    draw(g, W, H) {
      const s = W < 520, cx = W / 2, cy = H * .54, R = Math.min(W * .2, H * .2), ball = (x, y, r, p) => { const G = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); G.addColorStop(0, p ? '#FFC9A8' : '#EEF1F8'); G.addColorStop(.6, p ? '#FF793F' : '#B4BDD4'); G.addColorStop(1, p ? '#B8431A' : '#7E88A8'); pen.dot(g, x, y, r, G); if (p) pen.text(g, '+', x, y, { align: 'center', size: r * 1.1, w: 800, color: '#fff', halo: false }); };
      if (lab.p.mode === 'nuc') { for (let i = 0; i < 16; i++) { const a = i * 2.4, q = R * Math.sqrt((i + .3) / 16), p = i % 2 === 0, e = p ? 1 + k * 1.3 : 1 + k * .12, j = lab.p.strong ? Math.sin(t * 8 + i * 2) * 1.6 : 0; ball(cx + q * e * Math.cos(a) + j, cy + q * e * Math.sin(a), R * .3, p); } if (lab.on('lbl')) pen.text(g, '橘色：質子　灰色：中子', cx, H - 26, { align: 'center', size: 14, w: 700, color: C.muted }); if (lab.on('who') && lab.p.strong) pen.pill(g, '強力把它們黏在一起', cx, 92, C.brand, '#fff', 16); }
      if (lab.p.mode === 'pair') {
        const u = Math.min(W * .085, 62), d = lab.p.r * u / 2, r = Math.min(24, u * .46), st = FS(lab.p.r), el = FE(lab.p.r), a = cx - d, b = cx + d; pen.line(g, a, cy, b, cy, C.line, 2, [4, 6]); ball(a, cy, r, 1); ball(b, cy, r, 1);
        const Le = clamp(el * 9, 12, 80), Ls = clamp(st * 4.2, 0, 90); if (lab.on('el')) { pen.arrow(g, a - r, cy, a - r - Le, cy, '#B23F12', 6); pen.arrow(g, b + r, cy, b + r + Le, cy, '#B23F12', 6); pen.text(g, '靜電力往外推', cx, cy - r - 30, { align: 'center', size: 14, w: 700, color: '#B23F12' }); }
        if (lab.on('st') && Ls) { pen.arrow(g, a, cy + r + 14, a + Ls, cy + r + 14, C.brand, 7); pen.arrow(g, b, cy + r + 34, b - Ls, cy + r + 34, C.brand, 7); pen.text(g, '強力往內拉', cx, cy + r + 60, { align: 'center', size: 14, w: 700, color: '#4133C4' }); }
        if (lab.on('res')) pen.pill(g, lab.net() > 0 ? '互相拉住' : '互相推開', cx, 92, lab.net() > 0 ? C.brand : C.orange, lab.net() > 0 ? '#fff' : C.ink, 16);
        pen.dim(g, a, H - 40, b, H - 40, `${lab.p.r.toFixed(1)} × 10⁻¹⁵ m`, C.muted, { side: -14 });
      }
      if (lab.p.mode === 'beta') { const f = bt == null ? 0 : clamp(bt / 1.2, 0, 1), after = bt != null && bt > .5; ball(cx - (after ? 30 : 0), cy, 44, after); pen.text(g, after ? '質子' : '中子', cx - (after ? 30 : 0), cy + 64, { align: 'center', size: 16, w: 700 }); if (after) { const x = cx + 40 + (bt - .5) * 90, y = cy - (bt - .5) * 40; if (x < W - 20) { pen.dot(g, x, y, 12, C.blue, '#fff'); pen.text(g, '−', x, y, { align: 'center', size: 16, w: 800, color: '#fff', halo: false }); if (lab.on('lbl')) pen.text(g, '電子（β 射線）', x, y + 28, { align: 'center', size: 14, w: 700, color: C.blue }); } } if (bt != null && bt < .6) pen.dot(g, cx, cy, 44 + f * 60, `rgba(255,200,61,${.5 - f * .4})`); }
      if (lab.p.mode === 'touch') { const y = cy + 16; g.fillStyle = '#E8B98A'; g.beginPath(); g.roundRect(cx - 120, y, 240, 70, 8); g.fill(); g.fillStyle = '#A9A1F2'; g.beginPath(); g.roundRect(cx - 80, y - 92 + Math.sin(t * 3) * 2, 160, 78, 14); g.fill(); pen.text(g, '你的手', cx, y - 54, { align: 'center', size: 15, w: 700, halo: false }); pen.text(g, '桌子', cx, y + 40, { align: 'center', size: 15, w: 700, halo: false }); for (let i = 0; i < 6; i++) { const x = cx - 65 + i * 26; pen.dot(g, x, y - 22 + Math.sin(t * 3) * 2, 7, C.blue, '#fff'); pen.dot(g, x, y + 8, 7, C.blue, '#fff'); } if (lab.on('lbl')) pen.text(g, '兩邊的電子互相排斥', cx, y - 120, { align: 'center', size: 15, w: 700, color: C.blue }); }
      if (lab.p.mode === 'rank') {      // 四種力的小抄：先不排順序，排完才照強弱排好
        const d = lab.on('done'), Q = [['重力', '範圍無限遠', '拉住行星，最弱', C.muted, .12], ['強力', '約 10⁻¹⁵ m', '黏住原子核', '#4133C4', 1], ['電磁力', '範圍無限遠', '拉住電子、摩擦、彈力', '#B23F12', .72], ['弱力', '比原子核還短', '讓中子變成質子', '#1B7F57', .4]], O = d ? [1, 2, 3, 0] : [0, 1, 2, 3], y0 = 84, h = (H - y0 - 18) / 4, x0 = s ? 12 : W * .08, w = W - x0 * 2;
        O.forEach((i, r) => { const [n, a, b, c, v] = Q[i], y = y0 + r * h; g.beginPath(); g.roundRect(x0, y, w, h - 12, 16); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.line; g.stroke(); if (d) { g.beginPath(); g.roundRect(x0, y, w * (.18 + v * .82), h - 12, 16); g.fillStyle = c + '1F'; g.fill(); } const X = x0 + (d ? 50 : 18), ym = y + (h - 12) / 2; if (d) { pen.dot(g, x0 + 26, ym, 14, c); pen.text(g, r + 1 + '', x0 + 26, ym, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); } pen.text(g, n, X, ym, { size: s ? 16 : 20, w: 800, color: c, halo: false }); pen.text(g, b, X + (s ? 62 : 100), ym - 11, { size: s ? 13 : 15, w: 700, halo: false }); pen.text(g, a, X + (s ? 62 : 100), ym + 12, { size: 13, color: C.muted, halo: false }); });
      }
      if (lab.p.mode === 'sky') { g.fillStyle = '#171B3A'; g.fillRect(0, 0, W, H); for (let i = 0; i < 50; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, (i * 104729) % 991 / 991 * H, 1.2, 'rgba(255,255,255,.5)'); pen.dot(g, cx, cy, 30, '#FFC83D'); [[70, 2.1, '#6FC0FF'], [115, 1.2, '#FF9A6B'], [165, .8, '#C5A3FF']].forEach(([r, w, c]) => { r = Math.min(r, W * .42 * r / 165); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1.5; g.stroke(); pen.dot(g, cx + r * Math.cos(t * w), cy + r * Math.sin(t * w), 9, c, '#fff'); }); }
    },
    describe: () => ({ nuc: `原子核${lab.p.strong ? '穩穩地聚在一起' : '的質子互相推開飛散'}。`, pair: `兩個質子相距 ${lab.p.r}，${lab.net() > 0 ? '互相拉住' : '互相推開'}。`, beta: '中子變成質子並放出電子。', touch: '手和桌面的電子互相排斥。', sky: '行星受重力繞太陽運行。', rank: '四種力的範圍和作用整理。' })[lab.p.mode],
  });
  return lab;
};
;
/* js/labs/decay.js */
/*
 * 放射性。shield：三種射線的穿透力；half：64 個原子核逐次減半；chain：α、β 衰變時原子核怎麼變。
 * 為了看清楚，half 每次剛好衰變一半；實際上每個原子核何時衰變是隨機的，數量很多時才會很接近一半。
 */
WL.labs.decay = () => {
  const { C, pen, clamp } = WL, EL = { 82: '鉛', 83: '鉍', 84: '釙', 85: '砈', 86: '氡', 87: '鍅', 88: '鐳', 89: '錒', 90: '釷', 91: '鏷', 92: '鈾', 93: '錼', 94: '鈽' }; let t = 0, n = 0, f = 1, A = 238, Z = 92, ev = null;
  // 哪一個先衰變是隨機的：每次重來都重新抽順序
  let R = []; const draw64 = () => { R = Array.from({ length: 64 }, (_, i) => i); for (let i = 63; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [R[i], R[j]] = [R[j], R[i]]; } }, rank = i => R[i]; draw64();
  const GAP = Array.from({ length: 12 }, (_, i) => (i % 6 + Math.random() * .75) / 6);   // 射線粒子的間隔也不固定
  const lab = WL.lab({
    note: '每次剛好衰變一半，是為了看清楚。真正的衰變時間是隨機的，數量很多時才會很接近一半。',
    p: { mode: 'shield', wall: 'none', hot: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['shield', '穿透力'], ['half', '半衰期'], ['chain', '衰變']] },
      { key: 'wall', type: 'seg', label: '擋在前面的東西', options: [['none', '沒有'], ['paper', '一張紙'], ['al', '鋁板'], ['pb', '厚鉛磚']] },
      { key: 'go', type: 'button', label: '再過一個半衰期', act: l => l.go() },
      { key: 'hot', type: 'toggle', label: '用火加熱' },
      { key: 'alpha', type: 'button', label: '放出 α（氦原子核）', act: l => l.emit('a') },
      { key: 'beta', type: 'button', label: '放出 β（電子）', act: l => l.emit('b') },
    ],
    go() { if (n < 5 && f >= 1) { n++; f = 0; } }, n: () => n, left: () => 64 / 2 ** n, settled: () => f >= 1,
    emit(k) { if (Z < 84) return; ev = { k, t: 0 }; if (k === 'a') { A -= 4; Z -= 2; } else Z += 1; lab.seen[k] = true; }, A: () => A, Z: () => Z,
    blocked: r => ({ none: 0, paper: 1, al: 2, pb: 3 })[lab.p.wall] >= { a: 1, b: 2, g: 3 }[r],
    thorium() { A = 234; Z = 90; ev = null; },
    reset() { draw64(); n = 0; f = 1; A = 238; Z = 92; ev = null; }, onParam(k) { if (k.includes('mode')) lab.reset(); },
    update(dt) { t += dt; f = Math.min(1, f + dt * 1.1); if (ev) ev.t += dt; },
    draw(g, W, H) {
      const s = W < 520;
      if (lab.p.mode === 'shield') {
        const x0 = W * .16, xw = W * .56, x1 = W * .95; [['a', 'α', '#FF793F', .32], ['b', 'β', '#395FE9', .54], ['g', 'γ', '#8A3FFC', .76]].forEach(([k, name, c, y]) => { y = H * y; const stop = lab.blocked(k), e = stop ? xw : x1; pen.dot(g, x0 - 24, y, 20, c); pen.text(g, name, x0 - 24, y, { align: 'center', size: 20, w: 800, color: '#fff', halo: false }); if (k === 'g') { g.beginPath(); for (let x = x0; x < e; x += 2) x > x0 ? g.lineTo(x, y + 8 * Math.sin((x - t * 160) / 7)) : g.moveTo(x, y); g.strokeStyle = c; g.lineWidth = 3; g.stroke(); } else for (let i = 0; i < 6; i++) { const x = x0 + ((t * 130 + GAP[i + (k === 'b' ? 6 : 0)] * (x1 - x0)) % (x1 - x0)); if (x < e - 6) k === 'a' ? [[-5, -4], [5, -4], [-5, 5], [5, 5]].forEach(([a, b], j) => pen.dot(g, x + a, y + b, 5.5, j % 2 ? '#B4BDD4' : c)) : pen.dot(g, x, y, 5, c, '#fff'); } if (lab.on('res') && lab.p.wall !== 'none') pen.text(g, stop ? '擋住了' : '穿過去', x1 - 4, y - 24, { align: 'right', size: 14, w: 700, color: stop ? C.green : '#C43D3D' }); if (lab.on('who')) pen.text(g, { a: '氦原子核', b: '電子', g: '電磁波' }[k], x0 - 24, y + 34, { align: 'center', size: 13, w: 700, color: C.muted }); });
        const w = { none: 0, paper: 4, al: 14, pb: 46 }[lab.p.wall]; if (w) { g.fillStyle = { paper: '#fff', al: '#B9C3D6', pb: '#4B5268' }[lab.p.wall]; g.strokeStyle = '#7E88A8'; g.lineWidth = 2; g.beginPath(); g.roundRect(xw, H * .2, w, H * .68, 4); g.fill(); g.stroke(); pen.text(g, { paper: '一張紙', al: '鋁板', pb: '厚鉛磚' }[lab.p.wall], xw + w / 2, H * .92, { align: 'center', size: 14, w: 700 }); }
      }
      if (lab.p.mode === 'half') {
        const gr = lab.on('graph'), w = gr && !s ? W * .46 : Math.min(W * .7, H * .62), c = Math.min(w, H * .62) / 8, x0 = gr && !s ? W * .06 : (W - c * 8) / 2, y0 = s && gr ? H * .2 : H * .24, cc = s && gr ? c * .62 : c, xx = s && gr ? (W - cc * 8) / 2 : x0, a = 64 / 2 ** n, b = n ? 64 / 2 ** (n - 1) : 64;
        for (let i = 0; i < 64; i++) { const r = rank(i), alive = r < a, dying = !alive && r < b && f < 1; const x = xx + (i % 8 + .5) * cc, y = y0 + (Math.floor(i / 8) + .5) * cc; pen.dot(g, x, y, cc * .36 * (dying ? 1 + Math.sin(f * 3.14) * .5 : 1), alive ? C.orange : dying ? '#FFC83D' : '#D5DBEE'); }
        if (lab.on('cnt')) pen.pill(g, `還沒衰變：${a} 個`, xx + cc * 4, y0 - 20, C.ink, '#fff', 15);
        if (lab.p.hot) for (let i = 0; i < 5; i++) { const x = xx + (i + .7) * cc * 1.6; g.beginPath(); g.moveTo(x - 12, y0 + cc * 8 + 26); g.quadraticCurveTo(x - 10, y0 + cc * 8 + 4 + Math.sin(t * 9 + i) * 5, x, y0 + cc * 8 - 4); g.quadraticCurveTo(x + 12, y0 + cc * 8 + 6, x + 12, y0 + cc * 8 + 26); g.closePath(); g.fillStyle = '#FF793F'; g.fill(); }
        if (gr) { const X0 = s ? W * .14 : W * .62, X1 = W * .95, Y1 = s ? H * .92 : H * .82, Y0 = s ? H * .68 : H * .28, X = q => X0 + q / 5 * (X1 - X0), Y = v => Y1 - v / 64 * (Y1 - Y0); pen.line(g, X0, Y0 - 8, X0, Y1, '#5B6685', 2); pen.line(g, X0, Y1, X1, Y1, '#5B6685', 2); for (let q = 0; q <= 5; q++) pen.text(g, q + '', X(q), Y1 + 13, { align: 'center', size: 13, color: C.muted }); g.beginPath(); for (let q = 0; q <= n - 1 + f + 1e-6; q += .05) { const v = Y(64 / 2 ** q); q ? g.lineTo(X(q), v) : g.moveTo(X(q), v); } g.strokeStyle = C.brand; g.lineWidth = 3.5; g.stroke(); for (let q = 0; q <= n; q++) { pen.dot(g, X(q), Y(64 / 2 ** q), 6, C.orange, '#fff'); if (!s) pen.text(g, 64 / 2 ** q + '', X(q) + 6, Y(64 / 2 ** q) - 14, { size: 13, w: 700 }); } if (!s) { pen.text(g, '還沒衰變的個數', X0 - 6, Y0 - 42, { size: 13, w: 700, color: '#B23F12' }); pen.text(g, '過了幾個半衰期', X1, Y1 + 32, { align: 'right', size: 13, w: 700, color: C.muted }); } }
      }
      if (lab.p.mode === 'chain') {
        const cx = W * .42, cy = H * .5, R = Math.min(W * .16, H * .17); for (let i = 0; i < 34; i++) { const a = i * 2.4, q = R * Math.sqrt(i / 34); pen.dot(g, cx + q * Math.cos(a), cy + q * Math.sin(a), R * .2, i % 5 < 2 ? C.orange : '#A3AEC8', '#fff'); }
        pen.text(g, `${EL[Z] || ''}-${A}`, cx, cy + R + 34, { align: 'center', size: 22, w: 800 }); if (lab.on('az')) { pen.text(g, `質量數 ${A}`, cx, cy + R + 62, { align: 'center', size: 15, w: 700, color: C.blue }); pen.text(g, `原子序 ${Z}`, cx, cy + R + 84, { align: 'center', size: 15, w: 700, color: '#B23F12' }); }
        if (ev && ev.t < 2.4) { const x = cx + R + ev.t * 150, y = cy - ev.t * 40; if (ev.k === 'a') { [[-7, -6], [7, -6], [-7, 7], [7, 7]].forEach(([a, b], j) => pen.dot(g, x + a, y + b, 8, j % 2 ? '#A3AEC8' : C.orange, '#fff')); pen.text(g, 'α', x, y - 26, { align: 'center', size: 18, w: 800, color: '#B23F12' }); } else { pen.dot(g, x, y, 9, C.blue, '#fff'); pen.text(g, 'β', x, y - 22, { align: 'center', size: 18, w: 800, color: C.blue }); } }
      }
    },
    readouts: () => lab.p.mode === 'half' ? [['過了幾個半衰期', n + ' 個', C.blue, 'nR'], ['剩下的比例', n ? '1/' + 2 ** n : '全部', '#C2491A', 'lR']] : lab.p.mode === 'chain' ? [['質量數', A + '', C.blue, 'AR'], ['原子序', Z + '', '#C2491A', 'ZR']] : [],
    describe: () => lab.p.mode === 'half' ? `過了 ${n} 個半衰期，剩下 ${64 / 2 ** n} 個。` : lab.p.mode === 'chain' ? `${EL[Z]}，質量數 ${A}，原子序 ${Z}。` : '三種射線的穿透力。',
  });
  return lab;
};
;
/* js/labs/spring.js */
/*
 * 彈力與摩擦力。spring：掛重物的彈簧（F = kx）；fric：拉木箱，看摩擦力怎麼變。
 * 模型：木箱 50 N，最大靜摩擦力 15 N、動摩擦力 12 N；加放同重的箱子時都變 2 倍。
 */
WL.labs.spring = () => {
  const { C, pen, clamp } = WL; let t = 0, x = 0, v = 0, bx = 0, bv = 0, off = 0;
  const lab = WL.lab({
    note: '摩擦力的數值取自題庫：木箱重 50 N，最大靜摩擦力 15 N；動摩擦力取 12 N 示範「略小一點」。',
    p: { mode: 'spring', F: 2, k: 100, pull: 0, load: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['spring', '彈簧'], ['fric', '摩擦力']] },
      { key: 'F', type: 'range', label: '掛上的重量', min: 0, max: 10, step: 1, unit: 'N', color: C.orange },
      { key: 'k', type: 'seg', label: '彈簧（力常數 k）', options: [[100, '軟的 100 N/m'], [200, '硬的 200 N/m']] },
      { key: 'pull', type: 'range', label: '拉力', min: 0, max: 40, step: 1, unit: 'N', color: C.orange },
      { key: 'load', type: 'toggle', label: '再疊一個一樣的箱子' },
    ],
    cm: () => lab.p.F / lab.p.k * 100, max: () => lab.p.load ? 30 : 15, kin: () => lab.p.load ? 24 : 12, moving: () => bv > .02 || lab.p.pull > lab.max(), f: () => lab.moving() ? lab.kin() : lab.p.pull,
    reset() { x = lab.cm(); v = 0; bx = 0; bv = 0; off = 0; },
    onParam(k) { if (k.includes('mode') || k.includes('load')) { bv = 0; bx = 0; } },
    update(dt) { t += dt; const n = 6, h = dt / n; for (let i = 0; i < n; i++) { v += ((lab.cm() - x) * 130 - v * 9) * h; x += v * h; } if (lab.p.mode !== 'fric') return; const a = lab.moving() ? (lab.p.pull - lab.kin()) * .12 : 0; bv = Math.max(0, Math.min(4, bv + a * dt * 1.5)); if (lab.p.pull <= lab.kin() && bv < .05) bv = 0; off += bv * dt * 60; },
    draw(g, W, H) {
      const s = W < 520;
      if (lab.p.mode === 'spring') {
        const cx = W * (s ? .36 : .4), y0 = 84, u = (H - 230) / 10.5, L0 = 74, y1 = y0 + L0 + x * u, hard = lab.p.k > 150, n = 11; g.fillStyle = '#7E88A8'; g.beginPath(); g.roundRect(cx - 80, y0 - 14, 160, 12, 4); g.fill();
        g.beginPath(); g.moveTo(cx, y0 - 2); for (let i = 0; i <= n * 2; i++) g.lineTo(cx + (i === 0 || i === n * 2 ? 0 : i % 2 ? 20 : -20), y0 + 6 + (y1 - y0 - 12) * i / (n * 2)); g.lineTo(cx, y1); g.strokeStyle = hard ? '#4133C4' : '#5B6685'; g.lineWidth = hard ? 6 : 3.6; g.lineJoin = 'round'; g.stroke();
        const w = 34 + lab.p.F * 3; if (lab.p.F) { g.fillStyle = '#F07F45'; g.strokeStyle = '#A84A1C'; g.lineWidth = 2; g.beginPath(); g.roundRect(cx - w / 2, y1 + 4, w, w * .8, 6); g.fill(); g.stroke(); pen.text(g, lab.p.F + ' N', cx, y1 + 4 + w * .4, { align: 'center', size: 14, w: 800, color: '#5E2508', halo: false }); }
        const xr = cx + 96; pen.line(g, xr, y0 + L0, xr, y0 + L0 + 10 * u, '#5B6685', 2.5); for (let i = 0; i <= 10; i++) { pen.line(g, xr, y0 + L0 + i * u, xr + (i % 5 ? 7 : 12), y0 + L0 + i * u, '#5B6685', 2); if (i % 2 === 0) pen.text(g, i + (i ? '' : ' cm'), xr + 18, y0 + L0 + i * u, { size: 13, color: C.muted }); } pen.line(g, cx - 60, y0 + L0, xr, y0 + L0, '#A9B6E6', 2, [5, 6]); pen.line(g, cx + 22, y1, xr - 4, y1, C.orange, 2, [4, 4]);
        if (lab.see && lab.on('Fg') && lab.p.F) { const yb = y1 + 4 + w * .8 + 4; pen.arrow(g, cx, yb, cx, yb + 16 + lab.p.F * 5, '#B23F12', 6); pen.text(g, `重力 ${lab.p.F} N`, cx - 16, yb + 22, { align: 'right', size: 14, w: 700, color: '#B23F12' }); }
        if (lab.on('Fs') && lab.p.F) { pen.arrow(g, cx - w / 2 - 16, y1 + 24, cx - w / 2 - 16, y1 + 24 - 16 - lab.p.F * 5, C.brand, 6); pen.text(g, `彈力 ${lab.p.F} N`, cx - w / 2 - 28, y1 + 6, { align: 'right', size: 14, w: 700, color: '#4133C4' }); }
        return;
      }
      const gy = H * (lab.on('graph') && !s ? .5 : .6), cx = W * (s ? .4 : .4), bw = s ? 74 : 96, bh = s ? 56 : 70; g.fillStyle = '#D9CDBB'; g.fillRect(0, gy, W, 26); pen.line(g, 0, gy, W, gy, '#A08B6C', 3); for (let q = -(off % 40); q < W; q += 40) pen.dot(g, q + 10, gy + 13, 2.6, '#A08B6C');
      const box = y => { g.fillStyle = '#F2A56B'; g.strokeStyle = '#A84A1C'; g.lineWidth = 2; g.beginPath(); g.roundRect(cx - bw / 2, y, bw, bh, 6); g.fill(); g.stroke(); pen.text(g, '50 N', cx, y + bh / 2, { align: 'center', size: 15, w: 800, color: '#5E2508', halo: false }); }; box(gy - bh); if (lab.p.load) box(gy - bh * 2 - 2);
      const u = s ? 3 : 4.4, F = lab.p.pull, f = lab.f(); if (F) { pen.arrow(g, cx + bw / 2, gy - bh * .5, cx + bw / 2 + 6 + F * u, gy - bh * .5, '#B23F12', 7); pen.text(g, `拉力 ${F} N`, cx + bw / 2 + 8, gy - bh * .5 - 20, { size: 14, w: 700, color: '#B23F12' }); }
      if (f && lab.on('f')) { pen.arrow(g, cx - bw / 2, gy - 8, cx - bw / 2 - 6 - f * u, gy - 8, '#1F3AA8', 7); pen.text(g, `摩擦力 ${f} N`, cx - bw / 2 - 8, gy - 30, { align: 'right', size: 14, w: 700, color: '#1F3AA8' }); }
      pen.pill(g, lab.moving() ? '滑動了' : '沒有動', W / 2, 92, lab.moving() ? C.orange : C.ink, lab.moving() ? C.ink : '#fff', 16);
      if (lab.on('graph')) { const X0 = W * .16, X1 = W * .92, Y1 = H * .93, Y0 = H * (s ? .72 : .64), X = q => X0 + q / 40 * (X1 - X0), Y = q => Y1 - q / 32 * (Y1 - Y0), m = lab.max(), k = lab.kin(); pen.line(g, X0, Y0 - 6, X0, Y1, '#5B6685', 2); pen.line(g, X0, Y1, X1, Y1, '#5B6685', 2); pen.line(g, X(0), Y(0), X(m), Y(m), C.brand, 3.5); pen.line(g, X(m), Y(m), X(m), Y(k), C.brand, 2, [4, 4]); pen.line(g, X(m), Y(k), X(40), Y(k), C.brand, 3.5); if (lab.p.load) { pen.line(g, X(0), Y(0), X(15), Y(15), '#8D97B4', 2, [5, 5]); pen.line(g, X(15), Y(15), X(15), Y(12), '#8D97B4', 2, [5, 5]); pen.line(g, X(15), Y(12), X(40), Y(12), '#8D97B4', 2, [5, 5]); pen.text(g, '原本一個箱子', X(40), Y(12) + 14, { align: 'right', size: 13, w: 700, color: C.muted }); } pen.text(g, m + ' N', X(m), Y(m) - 13, { align: 'center', size: 13, w: 700 }); if (!lab.p.load) pen.text(g, k + ' N', X(40), Y(k) - 13, { align: 'right', size: 13, w: 700 }); pen.line(g, X(m), Y1 - 4, X(m), Y1 + 4, '#5B6685', 2); pen.text(g, m + '', X(m), Y1 + 13, { align: 'center', size: 13, color: C.muted }); pen.dot(g, X(F), Y(f), 7, C.orange, '#fff'); pen.text(g, '摩擦力', X0 - 8, Y0 + 4, { align: 'right', size: 13, w: 700, color: '#1F3AA8' }); pen.text(g, '拉力 →', X1, Y1 + 13, { align: 'right', size: 13, w: 700, color: '#B23F12' }); }
    },
    readouts: () => lab.p.mode === 'spring' ? [['掛上的重量', lab.p.F + ' N', '#C2491A', 'FR'], ['彈簧伸長', lab.cm().toFixed(1) + ' cm', C.blue, 'xR']] : [['拉力', lab.p.pull + ' N', '#C2491A', 'pR'], ['摩擦力', lab.f() + ' N', C.blue, 'fR']],
    describe: () => lab.p.mode === 'spring' ? `掛 ${lab.p.F} 牛頓，彈簧伸長 ${lab.cm()} 公分。` : `拉力 ${lab.p.pull} 牛頓，摩擦力 ${lab.f()} 牛頓，木箱${lab.moving() ? '滑動' : '靜止'}。`,
  });
  return lab;
};
;
/* js/labs/home.js */
/*
 * 家庭用電。link：串聯與並聯的兩顆燈泡；house：110 V 並聯迴路，總電流超過 20 A 就跳電。
 * 電器功率取自題庫：吹風機 1200 W、電熱水瓶 800 W、微波爐 1100 W；檯燈取 110 W 方便計算。
 */
WL.labs.home = () => {
  const { C, pen, clamp } = WL, AP = [['a', '吹風機', 1200], ['b', '電熱水瓶', 800], ['c', '微波爐', 1100], ['d', '檯燈', 110]]; let t = 0, trip = 0;
  const lab = WL.lab({
    note: '電壓固定 110 V，無熔絲開關的上限是 20 A。電流 = 功率 ÷ 電壓。',
    p: { mode: 'house', way: 'par', one: true, two: true, a: false, b: false, c: false, d: false, ext: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['link', '兩顆燈泡'], ['house', '廚房']] },
      { key: 'way', type: 'seg', label: '燈泡怎麼接', options: [['ser', '串聯（一條路）'], ['par', '並聯（各走各的）']] },
      { key: 'one', type: 'toggle', label: '甲燈泡的開關' }, { key: 'two', type: 'toggle', label: '乙燈泡的開關' },
      ...AP.map(([k, n, w]) => ({ key: k, type: 'toggle', label: `${n}　${w} W` })),
    ],
    P: () => AP.reduce((s, q) => s + (lab.p[q[0]] ? q[2] : 0), 0), I: () => lab.P() / 110, over: () => lab.I() > 20, count: () => AP.filter(q => lab.p[q[0]]).length,
    lit: k => lab.p.way === 'ser' ? lab.p.one && lab.p.two : lab.p[k], out: () => lab.over(),
    reset() { trip = 0; }, update(dt) { t += dt; trip = lab.over() ? Math.min(1, trip + dt * 2.5) : Math.max(0, trip - dt * 4); },
    draw(g, W, H) {
      const s = W < 520, wire = (pts, on) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.strokeStyle = on ? '#FF793F' : '#9AA5C6'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); if (on) { let L = 0; const seg = pts.slice(1).map((p, i) => { const l = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); L += l; return l; }); for (let d = (t * 90) % 34; d < L; d += 34) { let q = d, i = 0; while (q > seg[i]) q -= seg[i++]; const k = q / seg[i]; pen.dot(g, pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k, 3.6, '#FFC83D'); } } };
      if (lab.p.mode === 'link') {
        const x0 = W * .16, x1 = W * .84, ser = lab.p.way === 'ser', y0 = H * (ser && W < 520 ? .4 : .26), y1 = H * .84, A = lab.lit('one'), B = lab.lit('two'), bulb = (x, y, on, name, dx) => { if (on) { const G = g.createRadialGradient(x, y, 4, x, y, 62); G.addColorStop(0, 'rgba(255,200,61,.8)'); G.addColorStop(1, 'rgba(255,200,61,0)'); pen.dot(g, x, y, 62, G); } pen.dot(g, x, y, 24, on ? '#FFE07A' : '#EEF1F8', '#5B6685'); pen.line(g, x - 9, y + 4, x - 3, y - 7, '#5B6685', 2.5); pen.line(g, x - 3, y - 7, x + 3, y + 4, '#5B6685', 2.5); pen.line(g, x + 3, y + 4, x + 9, y - 7, '#5B6685', 2.5); pen.text(g, name, x - (dx || 0), y - (dx ? 0 : 40), { align: 'center', size: 16, w: 800 }); },
          // 開關：接上時橫桿連起來，關掉時真的斷開一段
          swt = (x, y, on, vert) => { g.save(); g.translate(x, y); if (vert) g.rotate(Math.PI / 2); g.fillStyle = '#F3F6FF'; g.fillRect(-19, -6, 38, 12); pen.dot(g, -19, 0, 5.5, C.ink); pen.dot(g, 19, 0, 5.5, C.ink); pen.line(g, -19, 0, on ? 19 : 12, on ? 0 : -24, C.ink, 5); g.restore(); if (!on) pen.text(g, '斷開', x + (vert ? 36 : 0), y + (vert ? 0 : 26), { align: vert ? 'left' : 'center', size: 14, w: 700, color: '#C43D3D' }); };
        if (ser) { const on = A && B, xa = W * .38, xb = W * .66; wire([[x0, y1], [x0, y0], [xa, y0], [xb, y0], [x1, y0], [x1, y1], [x0, y1]], on); swt((x0 + xa) / 2 + 6, y0, lab.p.one); swt((xb + x1) / 2 + 6, y0, lab.p.two); bulb(xa, y0, on, '甲'); bulb(xb, y0, on, '乙'); }
        else { const xa = W * .5, ya = H * .55; wire([[xa, y1], [x0, y1], [x0, y0], [xa, y0]], A || B); wire([[xa, y0], [xa, y1]], A); wire([[xa, y0], [x1, y0], [x1, y1], [xa, y1]], B); swt(xa, H * .73, lab.p.one, true); swt(x1, H * .73, lab.p.two, true); bulb(xa, ya, A, '甲', 42); bulb(x1, ya, B, '乙', 42); }
        const yb = (y0 + y1) / 2; g.fillStyle = '#fff'; g.fillRect(x0 - 24, yb - 16, 48, 32); pen.line(g, x0 - 22, yb - 9, x0 + 22, yb - 9, C.ink, 4); pen.line(g, x0 - 12, yb + 9, x0 + 12, yb + 9, C.ink, 7); pen.text(g, '電源', x0 + 30, yb, { size: 14, w: 700 }); return;
      }
      const y0 = H * .3, y1 = H * (s ? .62 : .72), xs = i => W * (s ? .3 + i * .194 : .27 + i * .185), on = !lab.over(), I = lab.I(); if (lab.p.ext) return lab.cord(g, W, H, wire); const lastOn = Math.max(-1, ...AP.map((q, i) => lab.p[q[0]] ? i : -1)); wire([[W * .06, y0], [xs(3), y0]], false); if (on && I > 0) wire([[W * .06, y0], [xs(lastOn), y0]], true);
      AP.forEach(([k, n, w], i) => { const x = xs(i), a = lab.p[k], live = a && on; wire([[x, y0], [x, y1 - 34]], live); g.fillStyle = live ? '#FFF1D6' : '#fff'; g.strokeStyle = live ? C.orange : '#9AA5C6'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - (s ? 32 : 44), y1 - 34, s ? 64 : 88, 72, 12); g.fill(); g.stroke(); pen.text(g, n, x, y1 - 12, { align: 'center', size: s ? 12.5 : 15, w: 700, halo: false }); pen.text(g, w + ' W', x, y1 + 14, { align: 'center', size: 13, halo: false, color: C.muted }); if (lab.on('Ie') && a) pen.text(g, (w / 110).toFixed(1) + ' A', x + 8, (y0 + y1) / 2 - 14, { size: 14, w: 700, color: '#B23F12' }); });
      const bx = W * (s ? .1 : .14); g.save(); g.translate(bx, y0); g.fillStyle = trip > .5 ? '#FFE3DC' : '#E6F6EE'; g.strokeStyle = trip > .5 ? '#C43D3D' : C.green; g.lineWidth = 3; g.beginPath(); g.roundRect(-28, -34, 56, 68, 10); g.fill(); g.stroke(); g.fillStyle = trip > .5 ? '#C43D3D' : C.green; g.beginPath(); g.roundRect(-11, trip > .5 ? 2 : -24, 22, 22, 5); g.fill(); g.restore(); pen.text(g, '無熔絲開關', Math.max(bx, s ? 38 : 46), y0 + 52, { align: 'center', size: s ? 12 : 13, w: 700 }); pen.text(g, '上限 20 A', Math.max(bx, s ? 36 : 46), y0 + 70, { align: 'center', size: s ? 12 : 13, color: C.muted });
      if (trip > .5) pen.pill(g, '跳電了！', W / 2, 92, '#C43D3D', '#fff', 18);
      if (lab.on('bar')) { const X0 = W * .1, w = W * .8, y = H * .9; g.fillStyle = '#E2E7F5'; g.beginPath(); g.roundRect(X0, y, w, 16, 8); g.fill(); g.fillStyle = lab.over() ? '#C43D3D' : C.orange; g.beginPath(); g.roundRect(X0, y, Math.max(1, Math.min(1, I / 30) * w), 16, 8); g.fill(); const q = X0 + w * 2 / 3; pen.line(g, q, y - 8, q, y + 24, C.ink, 3); pen.text(g, '20 A', q, y - 18, { align: 'center', size: 13, w: 700 }); }
    },
    /** 延長線：三台電器的電流全部經過同一條細線 */
    cord(g, W, H, wire) {
      const s = W < 520, y = H * .42, xp = W * .1, xs = W * (s ? .4 : .5), xe = W * (s ? .98 : .94), A = AP.filter(q => lab.p[q[0]]), n = A.length; g.fillStyle = '#fff'; g.strokeStyle = '#7E88A8'; g.lineWidth = 3; g.beginPath(); g.roundRect(xp - 26, y - 32, 52, 64, 10); g.fill(); g.stroke(); [-9, 9].forEach(d => { g.fillStyle = C.ink; g.fillRect(xp + d - 3, y - 11, 6, 20); }); pen.text(g, '牆上插座', xp, y + 50, { align: 'center', size: 13, w: 700 });
      const hot = .5 + .5 * Math.sin(t * 4); g.beginPath(); g.moveTo(xp + 26, y); g.lineTo(xs, y); g.strokeStyle = `rgba(229,53,43,${.18 + hot * .22})`; g.lineWidth = 26; g.stroke(); wire([[xp + 26, y], [xs, y]], true); pen.text(g, '延長線', (xp + 26 + xs) / 2, y + 28, { align: 'center', size: 14, w: 700 }); pen.text(g, `${lab.I().toFixed(1)} A 全部擠在這裡`, (xp + 26 + xs) / 2 + (s ? 10 : 0), y - 32, { align: 'center', size: s ? 13 : 17, w: 800, color: '#C43D3D' });
      g.fillStyle = '#fff'; g.strokeStyle = '#7E88A8'; g.lineWidth = 3; g.beginPath(); g.roundRect(xs, y - 22, xe - xs, 44, 12); g.fill(); g.stroke();
      A.forEach(([k, nm, w], i) => { const x = xs + (xe - xs) * (i + .5) / n, y1 = H * .78, bw = Math.min(88, (xe - xs) / n - 8); wire([[x, y1 - 36], [x, y]], true); [-6, 6].forEach(d => { g.fillStyle = C.ink; g.fillRect(x + d - 2, y - 8, 4, 14); }); g.fillStyle = '#FFF1D6'; g.strokeStyle = C.orange; g.lineWidth = 3; g.beginPath(); g.roundRect(x - bw / 2, y1 - 36, bw, 72, 12); g.fill(); g.stroke(); pen.text(g, nm, x, y1 - 12, { align: 'center', size: s ? 11 : 15, w: 700, halo: false }); pen.text(g, w + ' W', x, y1 + 14, { align: 'center', size: 13, halo: false, color: C.muted }); pen.text(g, (w / 110).toFixed(1) + ' A', x + (s ? -7 : 8), (y + y1) / 2 - 4, { align: s ? 'right' : 'left', size: s ? 13 : 14, w: 700, color: '#B23F12' }); });
    },
    readouts: () => lab.p.mode === 'house' ? [['總功率', lab.P() + ' W', C.brand, 'PR'], ['總電流', lab.I().toFixed(1) + ' A', '#C2491A', 'IR']] : [],
    describe: () => lab.p.mode === 'house' ? `開了 ${lab.count()} 台電器，總電流 ${lab.I().toFixed(1)} 安培${lab.over() ? '，跳電' : ''}。` : `甲燈泡${lab.lit('one') ? '亮' : '不亮'}，乙燈泡${lab.lit('two') ? '亮' : '不亮'}。`,
  });
  return lab;
};
;
/* js/labs/em.js */
/*
 * 電磁波。shake：電荷靜止、等速、來回加速時周圍的擾動；spec：電磁波譜；gap：波長和開口大小的關係（繞射）。
 * 模型：真空中 λ = c / f，c = 3 × 10⁸ m/s。頻譜各區的分界是慣用的約略值。
 */
WL.labs.em = () => {
  const { C, pen, clamp, sup } = WL, BAND = [[6, 9, '無線電波', '#8D97B4', '廣播、手機通訊'], [9, 11.5, '微波', '#5E9BD6', '微波爐、Wi-Fi'], [11.5, 14.6, '紅外線', '#D9534A', '遙控器、熱影像'], [14.6, 14.9, '可見光', '#2FBF4B', '眼睛看得到'], [14.9, 16.5, '紫外線', '#8A3FFC', '曬黑、殺菌'], [16.5, 19, 'X 射線', '#4A3FB0', '拍骨頭、行李檢查'], [19, 21, 'γ 射線', '#20253C', '原子核放出']]; let t = 0, R = [], next = 0;
  const lab = WL.lab({
    note: '頻譜各區的分界只是大約的習慣，波形的長短也只是示意。',
    p: { mode: 'spec', mv: 'still', f: 8, a: 1, air: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['shake', '電荷'], ['spec', '頻譜'], ['gap', '繞射']] },
      { key: 'mv', type: 'seg', label: '電荷怎麼動', options: [['still', '不動'], ['go', '等速前進'], ['shake', '來回振動']] },
      { key: 'f', type: 'range', label: '頻率', min: 6, max: 21, step: .25, color: C.brand, fmt: v => (10 ** (v % 1)).toFixed(1) + ' × 10' + sup(Math.floor(v)) + ' Hz' },
      { key: 'air', type: 'toggle', label: '加上地球的大氣層' },
      { key: 'a', type: 'range', label: '開口是波長的幾倍', min: 1, max: 6, step: 1, unit: '倍', color: C.orange },
    ],
    band: () => BAND.find(b => lab.p.f >= b[0] && lab.p.f < b[1]) || BAND[6], lam: () => 3e8 / 10 ** lab.p.f, through: () => { const n = lab.band()[2]; return n === '可見光' || n === '無線電波'; },
    reset() { R = []; next = 0; }, onParam(k) { if (k.includes('mv') || k.includes('mode')) lab.reset(); },
    update(dt) { t += dt; if (lab.p.mode === 'shake' && lab.p.mv === 'shake') { next -= dt; if (next <= 0) { next += .42; R.push(t); } } R = R.filter(q => t - q < 6); },
    draw(g, W, H) {
      const s = W < 520, cy = H * .54;
      if (lab.p.mode === 'shake') { const mv = lab.p.mv, x = mv === 'go' ? W * .1 + (t * 70) % (W * .8) : W / 2, y = mv === 'shake' ? cy + Math.sin(t * 7.5) * 34 : cy; if (mv === 'still' || mv === 'go') for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; pen.line(g, x + 26 * Math.cos(a), y + 26 * Math.sin(a), x + 100 * Math.cos(a), y + 100 * Math.sin(a), 'rgba(85,71,220,.35)', 2); } g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); R.forEach(q => { const r = (t - q) * 105; g.beginPath(); g.arc(W / 2, cy, r, 0, 7); g.strokeStyle = `rgba(255,121,63,${clamp(1 - r / W, .06, .8)})`; g.lineWidth = 4; g.stroke(); }); g.restore(); pen.dot(g, x, y, 20, C.blue, '#fff'); pen.text(g, '−', x, y, { align: 'center', size: 24, w: 800, color: '#fff', halo: false }); if (lab.on('res')) pen.pill(g, mv === 'shake' ? '有波往外傳！' : '沒有波傳出去', W / 2, 92, mv === 'shake' ? C.orange : C.ink, mv === 'shake' ? C.ink : '#fff', 16); return; }
      if (lab.p.mode === 'gap') { const l = 26, xg = W * .4, a = lab.p.a * l; g.save(); g.beginPath(); g.rect(0, 74, W, H - 74); g.clip(); for (let x = xg - ((-t * 60) % l + l) % l; x > 0; x -= l) pen.line(g, x, 74, x, H, 'rgba(57,95,233,.6)', 3); const n = Math.max(1, lab.p.a), edge = 1.5 / Math.max(1, lab.p.a * .8); for (let r = (t * 60) % l; r < W * .9; r += l) { const al = clamp(.75 - r / W, .05, .75); pen.line(g, xg + r, cy - a / 2, xg + r, cy + a / 2, `rgba(57,95,233,${al})`, 3); [-1, 1].forEach(d => { const th = Math.PI / 2 * clamp(edge, .16, 1), q0 = d < 0 ? -th : 0, q1 = d < 0 ? 0 : th; g.beginPath(); g.arc(xg, cy + d * a / 2, r, q0, q1); g.strokeStyle = `rgba(57,95,233,${al * .85})`; g.lineWidth = 3; g.stroke(); }); } g.restore(); g.fillStyle = C.ink; g.fillRect(xg - 6, 74, 12, cy - a / 2 - 74); g.fillRect(xg - 6, cy + a / 2, 12, H - cy - a / 2); if (lab.on('res')) pen.pill(g, lab.p.a <= 2 ? '散得很開' : lab.p.a <= 3 ? '散開一些' : '幾乎直直走', W * .72, 92, lab.p.a <= 2 ? C.orange : C.ink, lab.p.a <= 2 ? C.ink : '#fff', 16); return; }
      const x0 = W * .06, x1 = W * .94, X = v => x0 + (v - 6) / 15 * (x1 - x0), yb = H * (s ? .74 : .7), yl = yb + (s ? 52 : 86), am = s ? 22 : 34, b = lab.band(); BAND.forEach(q => { g.fillStyle = q === b ? q[3] : q[3] + '44'; if (q[2] === '可見光') { const G = g.createLinearGradient(X(q[0]), 0, X(q[1]), 0); ['#D43A2B', '#F2B705', '#2FBF4B', '#2F62F0', '#7A3FE0'].forEach((c, i) => G.addColorStop(i / 4, c)); g.fillStyle = G; } g.fillRect(X(q[0]), yb, X(q[1]) - X(q[0]), 34); if (lab.on('names') && !s) pen.text(g, q[2], (X(q[0]) + X(q[1])) / 2, yb + (q[2] === '可見光' ? 66 : 50), { align: 'center', size: 13, w: 700, color: q === b ? C.ink : C.muted }); });
      const px = X(lab.p.f); g.beginPath(); g.moveTo(px, yb - 3); g.lineTo(px - 9, yb - 17); g.lineTo(px + 9, yb - 17); g.closePath(); g.fillStyle = C.ink; g.fill(); pen.text(g, '← 頻率低・波長長', x0, yl, { size: 13, w: 700, color: C.muted }); pen.text(g, '頻率高・波長短 →', x1, yl, { align: 'right', size: 13, w: 700, color: C.muted });
      const w = 260 / 1.28 ** (lab.p.f - 6), ym = H * (s ? .56 : .42), xe = lab.p.air ? W * .5 : x1, pas = !lab.p.air || lab.through(), end = pas ? x1 : xe + 16; if (lab.p.air) { const G = g.createLinearGradient(xe, 0, xe + W * .2, 0); G.addColorStop(0, 'rgba(120,190,255,.15)'); G.addColorStop(1, 'rgba(120,190,255,.55)'); g.fillStyle = G; g.fillRect(xe, ym - 62, W * .2, 124); pen.text(g, '大氣層', xe + W * .1, ym - 74, { align: 'center', size: 13, w: 700, color: C.blue }); } g.beginPath(); for (let x = x0; x <= end; x += 1.2) { const y = ym + am * Math.sin((x - t * 120) / w * 6.283); x > x0 ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = b[3]; g.lineWidth = 3.5; g.stroke();
      if (lab.on('name')) pen.pill(g, b[2], W / 2, 92, b[3], '#fff', 17); if (lab.on('use')) pen.text(g, b[4], W / 2, 120, { align: 'center', size: 14, w: 700, color: C.muted });
      if (lab.p.air && lab.on('res')) pen.text(g, pas ? '到得了地面' : '被大氣吸收', x1, ym + 58, { align: 'right', size: 14, w: 700, color: pas ? C.green : '#C43D3D' });
    },
    readouts: () => lab.p.mode === 'spec' ? [['波段', lab.band()[2], C.brand, 'bR'], ['波長大約', '10' + sup(Math.round(Math.log10(lab.lam()))) + ' m', C.blue, 'lR'], ['真空中的速率', '3 × 10⁸ m/s', '#C2491A', 'cR']] : [],
    describe: () => lab.p.mode === 'spec' ? `${lab.band()[2]}，頻率 10 的 ${lab.p.f} 次方赫茲。` : lab.p.mode === 'gap' ? `開口是波長的 ${lab.p.a} 倍。` : '電荷運動時周圍的電磁場。',
  });
  return lab;
};
;
/* js/labs/heat.js */
/*
 * 熱與溫度。warm：同樣的熱量加熱 100 g 的水和鐵；mix：高溫鐵塊丟進冷水；gas：密閉容器裡的氣體分子；state：固液氣三態。
 * 模型：Q = msΔT，水比熱 1、鐵 0.11 cal/(g·°C)；氣體分子平均動能和絕對溫度成正比，速率和 √T 成正比。
 */
WL.labs.heat = () => {
  const { C, pen, clamp } = WL, SI = .11; let t = 0, m = 0, P = [], hits = 0;
  const seed = () => { P = Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, v = .72 + ((i * 7) % 10) / 16; return { x: ((i * 37) % 97) / 97, y: ((i * 53) % 89) / 89, vx: Math.cos(a) * v, vy: Math.sin(a) * v }; }); }; seed();
  const lab = WL.lab({
    note: '水和鐵都取 100 g。分子的數量和大小只是示意，速度的快慢照絕對溫度計算。',
    p: { mode: 'warm', Q: 0, c: 27, st: 'solid' },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['warm', '加熱'], ['mix', '冷熱接觸'], ['gas', '氣體分子'], ['state', '三態']] },
      { key: 'Q', type: 'range', label: '給的熱量', min: 0, max: 600, step: 100, unit: 'cal', color: C.orange },
      { key: 'go', type: 'button', label: '把熱鐵塊放進冷水', act: l => l.go() },
      { key: 'c', type: 'range', label: '氣體的溫度', min: -73, max: 527, step: 10, unit: '°C', color: C.orange },
      { key: 'st', type: 'seg', label: '狀態', options: [['solid', '固態'], ['liquid', '液態'], ['gas', '氣態']] },
    ],
    dW: () => lab.p.Q / 100, dI: () => lab.p.Q / 100 / SI, K: () => lab.p.c + 273, go() { m = .0001; }, Te: 0, m: () => m, done: () => m >= 1, hits: () => hits, saw: () => lab.st3.size, st3: new Set(),
    tI: () => { const e = (80 * SI + 20) / (1 + SI); return e + (80 - e) * (m ? Math.exp(-m * 5) * (1 - m) : 1); }, tW: () => { const e = (80 * SI + 20) / (1 + SI); return e + (20 - e) * (m ? Math.exp(-m * 5) * (1 - m) : 1); },
    reset() { m = 0; seed(); lab.st3 = new Set([lab.p.st]); }, onParam(k) { if (k.includes('st')) lab.st3.add(lab.p.st); if (k.includes('mode')) m = 0; },
    update(dt) { t += dt; if (m) m = Math.min(1, m + dt / 4); if (lab.p.mode !== 'gas') return; const k = Math.sqrt(lab.K() / 300) * .42; P.forEach(q => { q.x += q.vx * k * dt; q.y += q.vy * k * dt * 1.3; if (q.x < 0 || q.x > 1) { q.vx *= -1; q.x = clamp(q.x, 0, 1); hits++; } if (q.y < 0 || q.y > 1) { q.vy *= -1; q.y = clamp(q.y, 0, 1); hits++; } }); },
    thermo(g, x, y0, y1, v, max, col, txt) { g.fillStyle = '#fff'; g.strokeStyle = '#7E88A8'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - 9, y0, 18, y1 - y0, 9); g.fill(); g.stroke(); const h = clamp(v / max, 0, 1) * (y1 - y0 - 12); g.fillStyle = col; g.beginPath(); g.roundRect(x - 5, y1 - 6 - h, 10, h + 6, 5); g.fill(); pen.dot(g, x, y1 + 6, 14, col, '#7E88A8'); pen.text(g, txt, x + 18, y1 - 6 - h, { size: 16, w: 800, color: col }); },
    draw(g, W, H) {
      const s = W < 520, M = lab.p.mode;
      if (M === 'warm') { [[.28, '水 100 g', '#8CC4FF', lab.dW(), '#2F62D0'], [.72, '鐵 100 g', '#A9B3CD', lab.dI(), '#C2491A']].forEach(([k, n, c, d, tc]) => { const x = W * k, y = H * .8, w = Math.min(120, W * .26); g.fillStyle = c; g.beginPath(); g.roundRect(x - w / 2, y - 80, w, 80, 10); g.fill(); g.strokeStyle = '#5B6685'; g.lineWidth = 2.5; g.stroke(); pen.text(g, n, x, y - 40, { align: 'center', size: 16, w: 800, halo: false }); for (let i = 0; i < 4 && lab.p.Q; i++) { const fx = x - w * .33 + i * w * .22, h = 10 + lab.p.Q / 40 + Math.sin(t * 9 + i) * 3; g.beginPath(); g.moveTo(fx - 7, y + 26); g.quadraticCurveTo(fx - 6, y + 26 - h * .6, fx, y + 26 - h); g.quadraticCurveTo(fx + 7, y + 26 - h * .5, fx + 7, y + 26); g.closePath(); g.fillStyle = C.orange; g.fill(); } if (lab.on('th')) lab.thermo(g, x - 14, 96, y - 104, 20 + d, 80, tc, (20 + d).toFixed(0) + ' °C'); }); return; }
      if (M === 'mix') { const cx = W * .5, y1 = H * .86, w = Math.min(280, W * .56), y0 = H * .48, d = m ? 1 : 0, iy = y0 - 74 + d * Math.min(1, m * 8) * (y1 - y0 + 8), heat = v => { const k = clamp((v - 20) / 60, 0, 1); return `rgb(${Math.round(140 + 115 * k)},${Math.round(180 - 60 * k)},${Math.round(235 - 160 * k)})`; }; g.fillStyle = heat(lab.tW()); g.globalAlpha = .55; g.beginPath(); g.roundRect(cx - w / 2, y0, w, y1 - y0, 12); g.fill(); g.globalAlpha = 1; g.beginPath(); g.moveTo(cx - w / 2 - 4, y0 - 24); g.lineTo(cx - w / 2 - 4, y1); g.lineTo(cx + w / 2 + 4, y1); g.lineTo(cx + w / 2 + 4, y0 - 24); g.strokeStyle = '#7E88A8'; g.lineWidth = 5; g.stroke(); g.fillStyle = heat(lab.tI()); g.strokeStyle = '#5B6685'; g.lineWidth = 3; g.beginPath(); g.roundRect(cx - 36, iy, 72, 62, 8); g.fill(); g.stroke(); pen.text(g, '鐵塊', cx, iy + 31, { align: 'center', size: 15, w: 800, halo: false }); if (m > .1 && m < .85 && lab.on('q')) [-1, 1].forEach(k => pen.arrow(g, cx + k * 40, iy + 30, cx + k * 92, iy + 30, '#C2491A', 7)); if (lab.on('th') && m >= 1) { pen.text(g, '原本 80 °C', W * .06, H * .3 + 24, { size: 14, w: 700, color: C.muted }); pen.text(g, '原本 20 °C', W * .94, H * .3 + 24, { align: 'right', size: 14, w: 700, color: C.muted }); } if (lab.on('th')) { pen.text(g, `鐵塊 ${lab.tI().toFixed(0)} °C`, W * .06, H * .3, { size: 17, w: 800, color: '#C2491A' }); pen.text(g, `水 ${lab.tW().toFixed(0)} °C`, W * .94, H * .3, { align: 'right', size: 17, w: 800, color: '#2F62D0' }); } return; }
      if (M === 'state') {         // 三個盒子並排：按到的那個亮起來，按過的留著可以比
        const w = Math.min(230, W * .3), y0 = H * .28, y1 = H * .8, r = s ? 7 : 10;
        [['solid', '固態', '原地振動'], ['liquid', '液態', '可以流動'], ['gas', '氣態', '自由飛行']].forEach(([st, nm, ds], q) => { const cx = W * (.18 + q * .32), x0 = cx - w / 2, on = lab.p.st === st, saw = !lab.see || lab.st3.has(st); g.globalAlpha = on ? 1 : saw ? .6 : .25; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(x0, y0, w, y1 - y0, 16); g.fill(); g.strokeStyle = on ? C.brand : '#7E88A8'; g.lineWidth = on ? 5 : 3; g.stroke(); g.save(); g.clip();
          if (saw) for (let i = 0; i < 35; i++) { let x, y; if (st === 'solid') { x = cx - 3 * r * 2.2 + (i % 7) * r * 2.2 + Math.sin(t * 11 + i * 2) * 1.6; y = y1 - r - 6 - Math.floor(i / 7) * r * 2.15 + Math.cos(t * 13 + i) * 1.6; } else if (st === 'liquid') { x = x0 + r + 4 + ((i * 31) % 97) / 97 * (w - r * 2 - 8) + Math.sin(t * 1.2 + i * 1.7) * r; y = y1 - r - 5 - ((i * 17) % 35) / 35 * r * 7.500 + Math.cos(t * 1.5 + i) * 5; } else { const A = w - r * 2 - 8, B = y1 - y0 - r * 2 - 8, T = 2 * A, U = 2 * B, a = ((i * .377 % 1) * T + t * (60 + (i * 13) % 40)) % T, b = ((i * .618 % 1) * U + t * (50 + (i * 23) % 45)) % U; if (i > 9) continue; x = x0 + r + 4 + (a > A ? T - a : a); y = y0 + r + 4 + (b > B ? U - b : b); } pen.dot(g, x, y, r, '#7AA7F2', '#2F56D6'); }
          g.restore(); pen.text(g, nm, cx, y0 - 20, { align: 'center', size: s ? 15 : 18, w: 800, color: on ? '#4133C4' : C.ink }); if (saw) pen.text(g, ds, cx, y1 + 20, { align: 'center', size: s ? 13 : 15, w: 700, color: C.muted }); g.globalAlpha = 1; }); return; }
      const w = Math.min(W * (s ? .8 : .54), 420), x0 = W * (s ? .1 : .07), y0 = H * (s ? .22 : .24), h = H * (s ? .46 : .6), kk = clamp((lab.K() - 200) / 600, 0, 1); g.fillStyle = `rgb(${Math.round(225 + 30 * kk)},${Math.round(236 - 20 * kk)},${Math.round(255 - 50 * kk)})`; g.beginPath(); g.roundRect(x0, y0, w, h, 14); g.fill(); g.strokeStyle = '#7E88A8'; g.lineWidth = 5; g.stroke(); P.forEach(q => { const x = x0 + 13 + q.x * (w - 26), y = y0 + 13 + q.y * (h - 26), l = Math.sqrt(lab.K() / 300) * 15; pen.line(g, x - q.vx * l, y - q.vy * l, x, y, 'rgba(57,95,233,.3)', 4); pen.dot(g, x, y, 7, C.blue, '#fff'); });
      if (lab.on('ke')) { const X0 = s ? W * .1 : W * .7, bw = s ? W * .5 : 0; if (s) { const y = H * .8; g.fillStyle = '#E2E7F5'; g.fillRect(X0, y, W * .8, 18); g.fillStyle = C.orange; g.fillRect(X0, y, W * .8 * lab.K() / 800, 18); pen.text(g, `平均動能是 27 °C 時的 ${(lab.K() / 300).toFixed(2)} 倍`, X0, y - 16, { size: 13, w: 700 }); } else { const y1 = H * .84, hh = H * .5; g.fillStyle = '#E2E7F5'; g.fillRect(X0, y1 - hh, 54, hh); g.fillStyle = C.orange; g.fillRect(X0, y1 - hh * lab.K() / 800, 54, hh * lab.K() / 800); pen.line(g, X0 - 8, y1 - hh * 300 / 800, X0 + 62, y1 - hh * 300 / 800, C.ink, 2.5, [4, 4]); pen.text(g, '27 °C 時', X0 + 68, y1 - hh * 300 / 800, { size: 13, w: 700 }); pen.text(g, '平均動能', X0 + 27, y1 + 16, { align: 'center', size: 14, w: 700 }); pen.text(g, (lab.K() / 300).toFixed(2) + ' 倍', X0 + 27, y1 - hh * lab.K() / 800 - 14, { align: 'center', size: 16, w: 800, color: '#B23F12' }); } }
    },
    readouts: () => lab.p.mode === 'warm' ? [['水升高', lab.dW().toFixed(0) + ' °C', C.blue, 'wR'], ['鐵升高', lab.dI().toFixed(0) + ' °C', '#C2491A', 'iR']] : lab.p.mode === 'gas' ? [['攝氏溫度', String(lab.p.c).replace('-', '−') + ' °C', '#C2491A', 'cR'], ['絕對溫度', lab.K() + ' K', C.brand, 'KR']] : [],
    describe: () => ({ warm: `給 ${lab.p.Q} 卡的熱，水升高 ${lab.dW()} 度，鐵升高 ${lab.dI().toFixed(0)} 度。`, mix: `鐵塊 ${lab.tI().toFixed(0)} 度，水 ${lab.tW().toFixed(0)} 度。`, gas: `氣體溫度 ${lab.K()} K。`, state: { solid: '固態：粒子整齊排列，在原地振動。', liquid: '液態：粒子聚在一起，可以流動。', gas: '氣態：粒子離得很遠，自由飛行。' }[lab.p.st] })[lab.p.mode],
  });
  return lab;
};
;
/* js/labs/eff.js */
/*
 * 能量轉換的效率。one：一次轉換；two：兩次轉換連在一起；pump：抽蓄發電；fridge：熱自己往哪邊流。
 * 模型：有效輸出 = 輸入 × 各級效率相乘，其餘變成廢熱。效率數值為示意，可自行調整。
 */
WL.labs.eff = () => {
  const { C, pen, clamp } = WL; let t = 0, w = 0, d = 0;
  const lab = WL.lab({
    note: '效率的數值是示意用的，可以自己調。畫面中橘色是有用的能量，紅色是變成熱散掉的能量。',
    p: { mode: 'one', e1: 50, e2: 50, on: false, fridge: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['one', '轉換一次'], ['two', '轉換兩次'], ['pump', '抽蓄發電'], ['cool', '冷和熱']] },
      { key: 'e1', type: 'range', label: '第一次轉換的效率', min: 10, max: 100, step: 10, unit: '%', color: C.orange },
      { key: 'e2', type: 'range', label: '第二次轉換的效率', min: 10, max: 100, step: 10, unit: '%', color: C.orange },
      { key: 'on', type: 'toggle', label: '接上電（冰箱的壓縮機）' },
    ],
    out: () => lab.p.mode === 'one' ? lab.p.e1 : lab.p.e1 * lab.p.e2 / 100, gap: () => d,
    reset() { d = lab.p.fridge ? 1 : 0; w = 0; }, onParam(k) { if (k.includes('mode')) { d = 0; } if (k.includes('fridge') && lab.p.fridge) d = 1; },
    update(dt) { t += dt; w += dt; if (lab.p.mode === 'cool') d = clamp(d + (lab.p.on ? -1 : 1) * dt * .22, -.6, 1); },
    draw(g, W, H) {
      const s = W < 520, cy = H * .47;
      if (lab.p.mode === 'cool') { const f = 1 - Math.max(0, d), hot = 30 - 5 * Math.max(0, d) + (d < 0 ? -d * 10 : 0), cold = 20 + 5 * Math.max(0, d) + (d < 0 ? d * 10 : 0), bw = W * .3, y0 = H * .3, h = H * .42; tone = v => { const k = clamp((v - 14) / 22, 0, 1); return `rgb(${Math.round(160 + 95 * k)},${Math.round(205 - 25 * k)},${Math.round(255 - 105 * k)})`; }, fr = lab.p.fridge; [[W * .12, fr ? '廚房（外面）' : '左邊', hot], [W * .58, fr ? '冰箱裡面' : '右邊', cold]].forEach(([x, n, v], i) => { const v0 = fr ? 25 : i ? 20 : 30; if (Math.abs(v - v0) > .6) pen.text(g, `原本 ${v0} °C`, x + bw / 2, y0 - 18, { align: 'center', size: 14, w: 700, color: C.muted }); g.fillStyle = tone(v); g.beginPath(); g.roundRect(x, y0, bw, h, 16); g.fill(); g.lineWidth = 3; g.strokeStyle = '#7E88A8'; g.stroke(); pen.text(g, n, x + bw / 2, y0 + h * .35, { align: 'center', size: 15, w: 700, halo: false }); pen.text(g, v.toFixed(0) + ' °C', x + bw / 2, y0 + h * .62, { align: 'center', size: 24, w: 800, halo: false }); }); const xa = W * .43, xb = W * .57; if (lab.p.on) { pen.arrow(g, xb, y0 + h / 2, xa, y0 + h / 2, C.blue, 9); if (lab.on('lbl')) pen.text(g, '用電把熱從裡面搬到外面', W / 2, y0 + h + 34, { align: 'center', size: 15, w: 700, color: C.blue }); } else if (d < .98) { pen.arrow(g, xa, y0 + h / 2, xb, y0 + h / 2, '#C43D3D', 9); if (lab.on('lbl')) pen.text(g, '熱自己流過去', W / 2, y0 + h + 34, { align: 'center', size: 15, w: 700, color: '#C43D3D' }); } else if (lab.on('lbl')) pen.text(g, '一樣溫，不再流了', W / 2, y0 + h + 34, { align: 'center', size: 15, w: 700, color: C.muted }); return; }
      const two = lab.p.mode !== 'one', T = lab.p.mode === 'pump' ? ['離峰的電', '山上的水', '尖峰的電'] : two ? ['燃料', '機械能', '電能'] : ['輸入', '有用的輸出'], h0 = Math.min(110, H * .24), x = two ? [W * .1, W * .42, W * .76] : [W * .14, W * .64], e = [1, lab.p.e1 / 100, lab.p.e1 * lab.p.e2 / 1e4], nw = s ? 46 : 62;
      for (let i = 0; i < x.length - 1; i++) { const a = h0 * e[i], b = h0 * e[i + 1], xa = x[i] + nw, xb = x[i + 1], top = cy - h0 / 2; g.beginPath(); g.moveTo(xa, top); g.lineTo(xb, top); g.lineTo(xb, top + b); g.lineTo(xa, top + b); g.closePath(); g.fillStyle = 'rgba(255,160,80,.55)'; g.fill(); if (a - b > .5) { const xm = xa + (xb - xa) * .55, wd = Math.max(5, (a - b) * .7); g.beginPath(); g.moveTo(xa, top + b); g.lineTo(xm - 10, top + b); g.quadraticCurveTo(xm + wd, top + b, xm + wd, H * .74); g.lineTo(xm, H * .74); g.quadraticCurveTo(xm, top + a, xm - 16, top + a); g.lineTo(xa, top + a); g.closePath(); g.fillStyle = 'rgba(196,61,61,.42)'; g.fill(); pen.text(g, '廢熱', xm + wd / 2, H * .74 + 16, { align: 'center', size: 14, w: 700, color: '#C43D3D' }); if (lab.on('num')) pen.text(g, ((e[i] - e[i + 1]) * 100).toFixed(0) + ' J', xm + wd / 2, H * .74 + 37, { align: 'center', size: 16, w: 800, color: '#C43D3D' }); } for (let k = 0; k < 3; k++) { const q = ((t * .35 + k / 3) % 1); pen.dot(g, xa + (xb - xa) * q, top + b / 2, 4, '#fff'); } }
      x.forEach((X, i) => { const h = Math.max(8, h0 * e[i]); g.fillStyle = [C.brand, two && i === 1 ? C.blue : C.orange, C.orange][i]; g.beginPath(); g.roundRect(X, cy - h0 / 2, nw, h, 8); g.fill(); pen.text(g, T[i], X + nw / 2, cy - h0 / 2 - 18, { align: 'center', size: s ? 13 : 15, w: 700 }); if (i === 0 || lab.on('num')) pen.text(g, (e[i] * 100).toFixed(0) + ' J', X + nw / 2, cy - h0 / 2 + Math.max(h / 2, 8), { align: 'center', size: h > 20 ? 16 : 13, w: 800, color: h > 20 ? '#fff' : C.ink, halo: h > 20 ? false : undefined }); });
    },
    readouts: () => lab.p.mode === 'cool' ? [] : [['輸入', '100 J', C.brand, 'aR'], ['有用的輸出', lab.out().toFixed(0) + ' J', '#C2491A', 'oR'], ['總效率', lab.out().toFixed(0) + ' %', C.blue, 'eR']],
    describe: () => lab.p.mode === 'cool' ? '冷熱兩邊的溫度。' : `輸入 100 焦耳，有用的輸出 ${lab.out().toFixed(0)} 焦耳。`,
  });
  return lab;
};
;
/* js/labs/nuke.js */
/*
 * 核能。fis：中子撞鈾，連鎖反應；fus：核融合；mass：E = Δm c²；plant：核能發電廠的流程。
 * 模型：連鎖反應每次分裂放出 3 個中子（示意），控制棒會吸收多出來的中子。質量天平的差距放大了很多。
 */
WL.labs.nuke = () => {
  const { C, pen, clamp } = WL; let t = 0, ph = 0, N = [], F = [], cnt = 0, free = 0;
  const U = Array.from({ length: 35 }, (_, i) => [(i % 7 + .5) / 7, (Math.floor(i / 7) + .5) / 5]);
  const lab = WL.lab({
    note: '質量的變化其實非常小，天平的差距是放大後的示意。每次分裂放出的中子數也是示意。',
    p: { mode: 'fis', dm: 0, rod: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['fis', '核分裂'], ['chain', '連鎖反應'], ['fus', '核融合'], ['mass', '質量變能量']] },
      { key: 'go', type: 'button', label: '射入一顆中子', act: l => l.go() },
      { key: 'join', type: 'button', label: '把兩個原子核擠在一起', act: l => { if (l.p.mode === 'fus') l.go(); } },
      { key: 'rod', type: 'toggle', label: '插入控制棒' },
      { key: 'dm', type: 'range', label: '消失的質量 Δm', min: 0, max: 1, step: .1, unit: '公克', color: C.orange },
    ],
    go() { ph = .001; cnt = 0; N = [{ x: 0, y: .5, vx: .55, vy: 0 }]; F = []; U.forEach(u => { u[2] = 0; }); }, ph: () => ph, cnt: () => cnt, quiet: () => !N.length, E: () => lab.p.dm * 9e13, done: () => ph >= 1,
    reset() { ph = 0; N = []; F = []; cnt = 0; U.forEach(u => { u[2] = 0; }); if (lab.p.free) free = lab.p.free; }, onParam(k) { if (k.includes('mode')) lab.reset(); },
    update(dt) {
      t += dt; if (ph) ph = Math.min(1, ph + dt / 2.6); if (lab.p.mode !== 'chain') return;
      N.forEach(n => { n.x += n.vx * dt; n.y += n.vy * dt; U.forEach((u, i) => { if (!u[2] && !n.d && Math.hypot(u[0] - n.x, (u[1] - n.y) * .7) < .045) { u[2] = 1; n.d = 1; cnt++; F.push({ x: u[0], y: u[1], t: 0 }); for (let k = 0; k < 3; k++) { if (lab.p.rod && k) continue; const a = i * 1.7 + k * 2.09; N.push({ x: u[0], y: u[1], vx: Math.cos(a) * .55, vy: Math.sin(a) * .75, free: i }); } } }); });
      if (!lab.p.rod) free = Math.max(free, cnt); N = N.filter(n => !n.d && n.x > -.05 && n.x < 1.05 && n.y > -.05 && n.y < 1.05).slice(0, 90); F.forEach(q => { q.t += dt; }); F = F.filter(q => q.t < .7);
    },
    blob(g, x, y, r, n, seed) { for (let i = 0; i < n; i++) { const a = i * 2.4 + (seed || 0), q = r * Math.sqrt(i / n) * .82; pen.dot(g, x + q * Math.cos(a), y + q * Math.sin(a), r * .24, i % 5 < 2 ? C.orange : '#A3AEC8', '#fff'); } },
    draw(g, W, H) {
      const s = W < 520, cx = W / 2, cy = H * .47, M = lab.p.mode;
      if (M === 'chain') { const x0 = W * .1, w = W * .8, y0 = H * .25, h = H * .6, X = v => x0 + v * w, Y = v => y0 + v * h; if (lab.p.rod) for (let i = 1; i < 7; i++) { g.fillStyle = 'rgba(75,82,104,.8)'; g.fillRect(X(i / 7) - 4, y0 - 26, 8, h + 26); } U.forEach(u => pen.dot(g, X(u[0]), Y(u[1]), s ? 13 : 17, u[2] ? '#D5DBEE' : '#F2A56B', u[2] ? '#B9C3E2' : '#A84A1C')); F.forEach(q => pen.dot(g, X(q.x), Y(q.y), 16 + q.t * 50, `rgba(255,200,61,${.7 - q.t})`)); N.forEach(n => pen.dot(g, X(n.x), Y(n.y), 5.5, '#5B6685', '#fff')); if (lab.on('cnt')) pen.pill(g, `分裂了 ${cnt} 個`, cx, 84, C.ink, '#fff', 16); if (lab.see && lab.on('prev') && free) pen.text(g, `沒有控制棒時：${free} 個`, cx, 112, { align: 'center', size: 14, w: 700, color: '#B23F12' }); return; }
      if (M === 'mass') { const e = lab.p.dm, bw = W * .8, x0 = W * .1, y = H * .5; pen.text(g, `${e.toFixed(1)} 公克`, x0, H * .28, { size: 24, w: 800, color: '#B23F12' }); pen.text(g, '的質量不見了', x0, H * .28 + 28, { size: 14, w: 700, color: C.muted }); g.fillStyle = '#E2E7F5'; g.beginPath(); g.roundRect(x0, y, bw, 34, 12); g.fill(); if (e) { const G = g.createLinearGradient(x0, 0, x0 + bw, 0); G.addColorStop(0, '#FFC83D'); G.addColorStop(1, '#FF5A3D'); g.fillStyle = G; g.beginPath(); g.roundRect(x0, y, bw * e, 34, 12); g.fill(); } if (lab.on('E')) pen.text(g, `放出 ${(e * 9).toFixed(1)} × 10¹³ J`, x0, y + 62, { size: 22, w: 800 }); WL.drawBird(g, e > .4 ? 'wow' : 'happy', W * .85, H * .92, s ? 70 : 96); return; }
      if (M === 'both') {           // 分裂、融合左右對照
        [[.26, '核分裂', '大的裂開'], [.74, '核融合', '小的合起來']].forEach(([k, n, d], i) => { const x = W * k, w = W * .44, y0 = 78, h = H - y0 - 20, q = (t * .4 + i * .5) % 1, e = clamp((q - .25) / .3, 0, 1), y = y0 + h * .42, R = Math.min(w * .15, 40), a = i ? 1 - e : e; g.beginPath(); g.roundRect(x - w / 2, y0, w, h, 18); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.line; g.stroke();
          pen.text(g, n, x, y0 + 26, { align: 'center', size: 18, w: 800, color: C.brand, halo: false }); pen.text(g, d, x, y0 + 50, { align: 'center', size: 14, w: 700, color: C.muted, halo: false });
          if (e > 0 && e < 1) pen.dot(g, x, y, R * (1 + e * 1.5), `rgba(255,200,61,${.6 * (1 - e)})`); if (i ? a > .02 : a > .02) [-1, 1].forEach(j => lab.blob(g, x + j * (R * .5 + a * w * .19), y, i ? R * .95 : R * .8, i ? 3 : 14, j)); else lab.blob(g, x, y, i ? R * 1.05 : R * 1.1, i ? 5 : 26);
          pen.pill(g, '放出能量', x, y0 + h * .72, C.yellow, C.ink, s ? 13 : 15); pen.text(g, lab.on('done') ? '總質量變小' : '總質量？', x, y0 + h * .88, { align: 'center', size: s ? 14 : 17, w: 800, color: '#B23F12', halo: false }); }); return; }
      const fus = M === 'fus', r = Math.min(W * .1, H * .13), q = clamp((ph - .3) / .7, 0, 1), sp = q * W * .2;
      if (!fus) { if (ph < .3) { const j = ph > .24 ? Math.sin(t * 60) * 4 : 0; lab.blob(g, cx + j, cy, r * 1.25, 34); pen.text(g, '鈾原子核', cx, cy + r * 1.25 + 20, { align: 'center', size: 15, w: 700 }); if (ph) pen.dot(g, cx - W * .4 + (W * .4 - r) * Math.min(1, ph / .24), cy, 8, '#5B6685', '#fff'); } else { lab.blob(g, cx - 24 - sp, cy - sp * .16, r, 18); lab.blob(g, cx + 24 + sp, cy + sp * .16, r * .85, 14, 1); [[-.3, -1], [.1, 1], [.5, -.8]].forEach(([a, b]) => pen.dot(g, cx + a * sp * 1.4, cy + b * (20 + sp * .8), 7, '#5B6685', '#fff')); pen.dot(g, cx, cy, 30 + q * 110, `rgba(255,200,61,${.5 * (1 - q)})`); if (lab.on('lbl')) { pen.text(g, '較輕的原子核', cx - 24 - sp, cy - sp * .16 + r + 20, { align: 'center', size: 14, w: 700 }); pen.text(g, '較輕的原子核', cx + 24 + sp, cy + sp * .16 + r + 14, { align: 'center', size: 14, w: 700 }); } } }
      else {          // 氘（1 質子＋1 中子）和氚（1 質子＋2 中子）→ 氦（2 質子＋2 中子）＋ 1 顆中子
        const k = clamp(ph / .3, 0, 1), z = s ? 11 : 15, nu = (x, y, L) => L.forEach(([a, b, p]) => { pen.dot(g, x + a * z, y + b * z, z, p ? C.orange : '#A3AEC8', '#fff'); if (p) pen.text(g, '+', x + a * z, y + b * z, { align: 'center', size: z * 1.3, w: 800, color: '#fff', halo: false }); }), D2 = [[-.9, 0, 1], [.9, 0, 0]], T3 = [[-.95, .55, 1], [.95, .55, 0], [0, -1.05, 0]], HE = [[-.95, -.95, 1], [.95, -.95, 0], [-.95, .95, 0], [.95, .95, 1]];
        if (ph < .3) { const x1 = cx - W * .26 * (1 - k) - z * 1.800, x2 = cx + W * .26 * (1 - k) + z * 1.800; nu(x1, cy, D2); nu(x2, cy, T3); if (!ph) [[x1, '重氫', '1 質子＋1 中子'], [x2, '超重氫', '1 質子＋2 中子']].forEach(([x, n, m]) => { pen.text(g, n, x, cy + z * 2 + 22, { align: 'center', size: 15, w: 700 }); pen.text(g, m, x, cy + z * 2 + 42, { align: 'center', size: 13, color: C.muted }); }); }
        else { const x = cx - sp * .3, xn = cx + 30 + sp * 1.3, yn = cy - sp * .3; pen.dot(g, cx, cy, 30 + q * 120, `rgba(255,200,61,${.55 * (1 - q)})`); nu(x, cy, HE); pen.text(g, '氦原子核', x, cy + z * 2 + 24, { align: 'center', size: 15, w: 700 }); pen.text(g, '2 質子＋2 中子', x, cy + z * 2 + 44, { align: 'center', size: 13, color: C.muted }); pen.dot(g, xn, yn, z, '#A3AEC8', '#fff'); pen.text(g, '1 顆中子', xn, yn + z + 14, { align: 'center', size: 13, w: 700, color: C.muted }); }
      }
      if (lab.on('scale')) { const y = H * .82, a = ph >= .6 ? 1 : 0, L = Math.min(150, W * .3); pen.line(g, cx - L, y - 8 * 0 + a * 9, cx + L, y - a * 9, '#5B6685', 5); g.beginPath(); g.moveTo(cx, y); g.lineTo(cx - 14, y + 26); g.lineTo(cx + 14, y + 26); g.closePath(); g.fillStyle = '#5B6685'; g.fill(); pen.text(g, '反應前的質量', cx - L, y + 24 + a * 9, { align: 'center', size: 13, w: 700, color: '#B23F12' }); pen.text(g, a ? '反應後（輕一點）' : '？', cx + L, y + 24 - a * 9, { align: 'center', size: 13, w: 700, color: C.blue }); }
      if (ph >= .45 && lab.on('en')) pen.pill(g, '放出能量！', cx, 92, C.yellow, C.ink, 17);
    },
    readouts: () => lab.p.mode === 'mass' ? [['消失的質量', lab.p.dm.toFixed(1) + ' g', '#C2491A', 'mR'], ['放出的能量', (lab.p.dm * 9).toFixed(1) + ' × 10¹³ J', C.brand, 'ER']] : [],
    describe: () => lab.p.mode === 'mass' ? `消失 ${lab.p.dm} 公克的質量，放出 ${(lab.p.dm * 9).toFixed(1)} 乘以 10 的 13 次方焦耳。` : lab.p.mode === 'chain' ? `已經分裂 ${cnt} 個原子核。` : lab.p.mode === 'fus' ? '兩個輕原子核結合成氦。' : '中子撞上鈾原子核，分裂成兩塊。',
  });
  return lab;
};
;
/* js/labs/black.js */
/*
 * 黑體輻射。star：溫度和光譜；step：能量一份一份；earth：地球的能量平衡與溫室效應。
 * 模型：普朗克定律；峰值波長 λ = 3 × 10⁶ / T（nm，與題庫 6000 K ↔ 500 nm 一致）；總輻射只看曲線面積，不給倍數（四次方關係不在高中課綱）。地球溫度為單層大氣的簡化模型。
 */
WL.labs.black = () => {
  const { C, pen, clamp } = WL; let t = 0, tj = 0; const B = (l, T) => { const x = 14900000 / (l * T); return 1 / Math.pow(l / 500, 5) / (Math.exp(Math.min(60, x)) - 1); };
  const lab = WL.lab({
    note: '曲線下的面積代表放出的總能量。地球的溫度用簡化模型計算，只看變化的方向。',
    p: { mode: 'star', T: 4000, old: false, gas: 40, ref: 0, norm: false },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['star', '發熱的物體'], ['step', '能量一份份'], ['earth', '地球']] },
      { key: 'T', type: 'range', label: '表面溫度', min: 3000, max: 7000, step: 500, unit: 'K', color: C.orange },
      { key: 'old', type: 'toggle', label: '顯示古典物理的預測' },
      { key: 'gas', type: 'range', label: '大氣中的溫室氣體', min: 0, max: 100, step: 10, color: C.orange, fmt: v => v === 0 ? '沒有' : v < 40 ? '少' : v < 70 ? '中等' : '多' },
    ],
    peak: () => 3e6 / lab.p.T, Te: () => 255 * (1 + lab.p.gas / 100 * 1.5) ** .25 - 273,
    rgb(T) { return T < 3600 ? '#FF6A3D' : T < 4600 ? '#FFA04A' : T < 5600 ? '#FFD35A' : T < 6400 ? '#FFF6DC' : '#CFE0FF'; }, reset() { tj = lab.Te(); },
    update(dt) { t += dt; tj += (lab.Te() - tj) * Math.min(1, dt * 2); },
    draw(g, W, H) {
      const s = W < 520, M = lab.p.mode;
      if (M === 'step') { const y1 = H * .84; [[.3, '古典：像斜坡，多少都可以', 0], [.72, '普朗克：像樓梯，一次一份', 1]].forEach(([k, n, st]) => { const x = W * k, w = Math.min(W * .32, 210), h = H * .42; g.beginPath(); g.moveTo(x - w / 2, y1); if (st) for (let i = 0; i < 4; i++) { g.lineTo(x - w / 2 + w * i / 4, y1 - h * (i + 1) / 4); g.lineTo(x - w / 2 + w * (i + 1) / 4, y1 - h * (i + 1) / 4); } else g.lineTo(x + w / 2, y1 - h); g.lineTo(x + w / 2, y1); g.closePath(); g.fillStyle = st ? 'rgba(85,71,220,.18)' : 'rgba(141,151,180,.2)'; g.fill(); g.strokeStyle = st ? C.brand : '#8D97B4'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); const q = (t * .32) % 1, bx = x - w / 2 + w * (st ? (Math.floor(q * 4) + .5) / 4 : q), by = y1 - h * (st ? (Math.floor(q * 4) + 1) / 4 : q); WL.drawBird(g, st ? 'joy' : 'happy', bx, by, s ? 40 : 54); pen.text(g, s ? n.split('：')[0] : n, x, y1 + 24, { align: 'center', size: 14, w: 700 }); if (st && lab.on('hf')) for (let i = 0; i < 4; i++) pen.text(g, (i ? i + 1 : '') + 'hf', x + w / 2 + 8, y1 - h * (i + 1) / 4, { size: 14, w: 700, color: C.brand }); }); return; }
      if (M === 'earth') { g.fillStyle = '#171B3A'; g.fillRect(0, 0, W, H); const cx = W * .5, cy = H * 1.02, R = H * .42, ga = lab.p.gas / 100; const A = g.createRadialGradient(cx, cy, R, cx, cy, R + 70); A.addColorStop(0, `rgba(255,170,120,${.15 + ga * .6})`); A.addColorStop(1, 'rgba(255,170,120,0)'); pen.dot(g, cx, cy, R + 70, A); const G = g.createRadialGradient(cx - R * .3, cy - R * .6, 10, cx, cy, R); G.addColorStop(0, '#9FD0FF'); G.addColorStop(1, '#2A5BC0'); pen.dot(g, cx, cy, R, G); pen.dot(g, W * .06, H * .22, 50, '#FFC83D'); const wv = (x0, y0, x1, y1, c, l, w) => { const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); g.save(); g.translate(x0, y0); g.rotate(a); g.beginPath(); for (let i = 0; i < L - 14; i += 2) { const q = 6 * Math.sin((i - t * 70) / l); i ? g.lineTo(i, q) : g.moveTo(i, q); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.restore(); pen.arrow(g, x1 - 16 * Math.cos(a), y1 - 16 * Math.sin(a), x1, y1, c, w + 1); }; wv(W * .13, H * .27, W * .4, H * .62, '#FFE07A', 4, 3.5); wv(W * .56, H * .61, W * .64, H * .18, '#FF8A6B', 9, 2 + (1 - ga) * 4); if (ga) { wv(W * .74, H * .46, W * .68, H * .68, '#FF8A6B', 9, 1.5 + ga * 5); } if (lab.on('lbl')) { pen.text(g, '陽光（可見光最多）', W * (W < 520 ? .24 : .27), H * .34, { size: W < 520 ? 12.5 : 14, w: 700, color: '#FFE07A', halo: false }); pen.text(g, '地球放出的紅外線', W * .65, H * .2, { size: 14, w: 700, color: '#FFB8A2', halo: false }); if (ga) pen.text(g, '被氣體送回來', W * .76, H * .5, { size: 14, w: 700, color: '#FFB8A2', halo: false }); } pen.text(g, `地表平均 ${tj.toFixed(0).replace('-', '−')} °C`, cx, H * .86, { align: 'center', size: 20, w: 800, color: '#fff', halo: false }); return; }
      const T = lab.p.T, k = s ? .62 : 1, sx = W * (s ? .85 : .84), sy = s ? 108 : Math.max(140, H * .28), G = g.createRadialGradient(sx, sy, 6 * k, sx, sy, 74 * k); G.addColorStop(0, '#fff'); G.addColorStop(.45, lab.rgb(T)); G.addColorStop(.62, lab.rgb(T) + 'AA'); G.addColorStop(1, lab.rgb(T) + '00'); g.fillStyle = 'rgba(23,27,58,.92)'; g.beginPath(); g.roundRect(sx - 66 * k, sy - 58 * k, 132 * k, 116 * k, 20 * k); g.fill(); pen.dot(g, sx, sy, 58 * k, G);
      const X0 = W * .1, X1 = W * .94, Y1 = H * .88, Y0 = H * .3, X = l => X0 + (l - 100) / 1900 * (X1 - X0), mx = lab.p.norm ? B(3e6 / T, T) * 1.25 : B(3e6 / (lab.p.ref ? 6200 : 7000), lab.p.ref ? 6200 : 7000), Y = v => Y1 - v / mx * (Y1 - Y0); const V = g.createLinearGradient(X(380), 0, X(760), 0); ['#7A3FE0', '#2F62F0', '#1FB5C6', '#2FBF4B', '#E8D400', '#FF8A1F', '#D43A2B'].forEach((c, i) => V.addColorStop(i / 6, c)); g.globalAlpha = .28; g.fillStyle = V; g.fillRect(X(380), Y0, X(760) - X(380), Y1 - Y0); g.globalAlpha = 1; pen.text(g, '可見光', (X(380) + X(760)) / 2, Y1 + 14, { align: 'center', size: 13, w: 700, color: C.muted }); pen.text(g, '波長長 →', X1, Y1 + 14, { align: 'right', size: 13, w: 700, color: C.muted }); pen.text(g, '紫外線', X0 + 2, Y1 + 14, { size: 13, w: 700, color: C.muted });
      const cur = (TT, c, w, dash, fill) => { g.beginPath(); for (let l = 100; l <= 2000; l += 8) { const y = Math.max(74, Y(B(l, TT))); l > 100 ? g.lineTo(X(l), y) : g.moveTo(X(l), y); } if (fill) { g.save(); g.lineTo(X1, Y1); g.lineTo(X0, Y1); g.closePath(); g.fillStyle = fill; g.fill(); g.restore(); g.beginPath(); for (let l = 100; l <= 2000; l += 8) { const y = Y(B(l, TT)); l > 100 ? g.lineTo(X(l), y) : g.moveTo(X(l), y); } } g.setLineDash(dash || []); g.strokeStyle = c; g.lineWidth = w; g.stroke(); g.setLineDash([]); };
      if (lab.see && lab.on('ref') && lab.p.ref) { cur(lab.p.ref, '#7E88A8', 2.5, [5, 5]); if (T !== lab.p.ref) pen.text(g, `原本 ${lab.p.ref} K`, X(1150), Y(B(1150, lab.p.ref)) + 14, { size: 14, w: 700, color: C.muted }); } cur(T, '#E0581F', 4, null, lab.on('area') ? 'rgba(255,140,70,.25)' : null); pen.line(g, X0, Y1, X1, Y1, '#5B6685', 2.5);
      if (lab.p.old) { g.save(); g.beginPath(); g.rect(X0, 76, X1 - X0, Y1 - 76); g.clip(); g.beginPath(); for (let l = 100; l <= 2000; l += 8) { const x = 14900000 / (l * T), y = Y(1 / Math.pow(l / 500, 5) / x); l > 100 ? g.lineTo(X(l), y) : g.moveTo(X(l), y); } g.setLineDash([8, 6]); g.strokeStyle = '#4A3FB0'; g.lineWidth = 3; g.stroke(); g.setLineDash([]); g.restore(); ['古典的預測：', '往短波長衝到無限大'].forEach((q, i) => pen.text(g, q, W * (s ? .56 : .47), H * (s ? .56 : .3) + i * 20, { size: s ? 13 : 14, w: 700, color: '#4A3FB0' })); }
      if (lab.on('peak')) { const l = lab.peak(), y = Y(B(l, T)); pen.line(g, X(l), y, X(l), Y1, C.ink, 2, [4, 4]); pen.dot(g, X(l), y, 7, C.orange, '#fff'); pen.text(g, `最強在 ${l.toFixed(0)} nm`, X(l), y - 18, { align: X(l) < W * .3 ? 'left' : 'center', size: 15, w: 800 }); }
    },
    readouts: () => lab.p.mode === 'star' ? [['表面溫度', lab.p.T + ' K', '#C2491A', 'TR'], ['最強的波長', lab.peak().toFixed(0) + ' nm', C.brand, 'pR']] : [],
    describe: () => lab.p.mode === 'star' ? `表面溫度 ${lab.p.T} K，最強的波長 ${lab.peak().toFixed(0)} 奈米。` : lab.p.mode === 'earth' ? `地表平均溫度 ${lab.Te().toFixed(0)} 度。` : '能量一份一份交換。',
  });
  return lab;
};
;
/* js/labs/matter.js */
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
;
/* js/labs/spectrum.js */
/*
 * 原子光譜。電子只能待在特定的能階；往下跳放出光子，往上跳吸收光子。
 * 數值：氫 E = −13.6/n² eV；鈉取 3s −5.139、3p −3.035、4p −1.39、4d −0.86 eV。λ = 1240 / ΔE（nm）。
 */
WL.labs.spectrum = () => {
  const { C, pen, clamp } = WL, AT = { H: ['氫', [-13.6, -3.4, -1.51, -.85]], Na: ['鈉', [-5.139, -3.0351, -1.39, -.86]] }; let t = 0, at = 2, jump = null, seen = [], last = null, ab = null;
  const rgb = l => l > 760 ? '#8A2B2B' : l > 620 ? '#E5352B' : l > 590 ? '#FF8A1F' : l > 570 ? '#E8B400' : l > 495 ? '#23A455' : l > 450 ? '#1F9BD0' : l > 380 ? '#6E3BE8' : '#9A8BC4';
  const lab = WL.lab({
    note: '能階的數值取自氫和鈉的實際資料。能階圖的間隔為了看清楚有調整，不是等比例。',
    p: { el: 'H', up: 3, lo: 2, E: 1.5, mode: 'emit' },
    controls: [
      { key: 'mode', type: 'seg', label: '實驗台', options: [['emit', '放出光'], ['absorb', '吸收光']] },
      { key: 'el', type: 'seg', label: '原子', options: [['H', '氫'], ['Na', '鈉']] },
      { key: 'up', type: 'seg', label: '從哪一層往下跳', options: [[2, '第 2 層'], [3, '第 3 層'], [4, '第 4 層']] },
      { key: 'lo', type: 'seg', label: '跳到哪一層', options: [[1, '第 1 層'], [2, '第 2 層'], [3, '第 3 層']] },
      { key: 'go', type: 'button', label: '跳下去', act: l => l.go() },
      { key: 'E', type: 'range', label: '射入光子的能量', min: 1, max: 3, step: .1, color: C.brand, fmt: v => lab.val(v).toFixed(2) + ' eV' },
      { key: 'shoot', type: 'button', label: '射入光子', act: l => l.shoot() },
    ],
    lv: () => AT[lab.p.el][1], val: v => Math.abs(v - 1.9) < .01 ? 1.89 : Math.abs(v - 2.6) < .01 ? 2.55 : v,      // 滑桿到 1.9、2.6 時對準氫的能階差
    dE: () => lab.lv()[lab.p.up - 1] - lab.lv()[lab.p.lo - 1], lam: () => 1240 / lab.dE(), last: () => last, lines: () => seen, ab: () => ab,
    go() { if (lab.p.up <= lab.p.lo) return; jump = { t: 0, a: lab.p.up, b: lab.p.lo, l: lab.lam(), E: lab.dE() }; },
    shoot() { const E = lab.val(lab.p.E), L = lab.lv(), hit = [3, 4].find(n => Math.abs(L[n - 1] - L[1] - E) < .012); ab = { t: 0, E, hit: hit || 0 }; },
    reset() { at = lab.p.mode === 'absorb' ? 2 : lab.p.up; jump = null; seen = []; last = null; ab = null; }, onParam(k) { if (k.includes('el') || k.includes('mode')) lab.reset(); else if (k.includes('up') || k.includes('lo')) { at = lab.p.up; jump = null; } },
    update(dt) { t += dt; if (jump) { jump.t += dt; if (jump.t > .35 && !jump.d) { jump.d = 1; at = jump.b; last = { a: jump.a, b: jump.b, l: jump.l, E: jump.E }; if (!seen.some(q => Math.abs(q - jump.l) < 1)) seen.push(jump.l); } if (jump.t > 1.8) { jump = null; at = lab.p.up; } } if (ab) { ab.t += dt; if (ab.hit && ab.t > .7) at = ab.hit; if (ab.t > 2.4) { at = 2; ab.t = 9; } } else if (lab.p.mode === 'absorb') at = 2; },
    /** 太陽光（連續的彩虹）和氫氣（只有幾條線）上下對照 */
    cmp(g, W, H) {
      const x0 = W * .08, w = W * .84, h = H * .15, X = l => x0 + (l - 380) / 380 * w; [[H * .3, '太陽光通過三稜鏡'], [H * .64, '發光的氫氣通過三稜鏡']].forEach(([y, n], i) => { pen.text(g, n, x0, y - 20, { size: 17, w: 800 }); g.fillStyle = '#12152A'; if (!i) { const G = g.createLinearGradient(x0, 0, x0 + w, 0); [['#6E3BE8', 0], ['#2F62F0', .2], ['#1FB5C6', .32], ['#23A455', .42], ['#E8D400', .54], ['#FF8A1F', .62], ['#E5352B', .75], ['#7A1414', 1]].forEach(q => G.addColorStop(q[1], q[0])); g.fillStyle = G; } g.beginPath(); g.roundRect(x0, y, w, h, 10); g.fill(); if (i) [410, 434, 486, 656].forEach(l => pen.line(g, X(l), y + 4, X(l), y + h - 4, rgb(l), 6)); pen.text(g, '紫', x0, y + h + 18, { size: 13, w: 700, color: C.muted }); pen.text(g, '紅', x0 + w, y + h + 18, { align: 'right', size: 13, w: 700, color: C.muted }); });
    },
    draw(g, W, H) {
      if (lab.p.mode === 'cmp') return lab.cmp(g, W, H);
      const s = W < 520, x0 = W * .2, x1 = W * (s ? .72 : .6), Ys = [H * .7, H * .48, H * .35, H * .26], L = lab.lv(), em = lab.p.mode === 'emit';
      L.forEach((E, i) => { pen.line(g, x0, Ys[i], x1, Ys[i], '#5B6685', 3.5); pen.text(g, `第 ${i + 1} 層`, x0 - 10, Ys[i], { align: 'right', size: 14, w: 700 }); if (lab.on('ev')) pen.text(g, `${String(+E.toFixed(2)).replace('-', '−')} eV`, x1 + 10, Ys[i], { size: 14, w: 700, color: C.brand }); });
      const xe = x0 + (x1 - x0) * .42, y = jump && jump.t < .35 ? Ys[jump.a - 1] + (Ys[jump.b - 1] - Ys[jump.a - 1]) * jump.t / .35 : Ys[at - 1]; pen.dot(g, xe, y - 13, 12, C.blue, '#fff'); pen.text(g, '−', xe, y - 13, { align: 'center', size: 15, w: 800, color: '#fff', halo: false });
      const wave = (x, yy, col, len) => { g.beginPath(); for (let i = -22; i <= 22; i++) { const q = 9 * Math.cos(i / 22 * 1.57) * Math.sin(i / 22 * len); i > -22 ? g.lineTo(x + i, yy + q) : g.moveTo(x + i, yy + q); } g.strokeStyle = col; g.lineWidth = 4; g.stroke(); };
      if (jump && jump.t > .35) wave(xe + 30 + (jump.t - .35) * W * .5, (Ys[jump.a - 1] + Ys[jump.b - 1]) / 2, rgb(jump.l), 4 + jump.E * 3);
      if (ab && ab.t < 2.4) { const x = W * .02 + ab.t / .7 * (xe - W * .02), hit = ab.hit; if (ab.t < .7 || !hit) wave(x, Ys[1] - 13, rgb(1240 / ab.E), 4 + ab.E * 3); if (ab.t > .7) pen.pill(g, hit ? '吸收了！跳上去' : '沒有反應，光直接穿過去', W / 2, 92, hit ? C.orange : C.ink, hit ? C.ink : '#fff', 16); }
      // 光譜
      const bx = W * .08, bw = W * .84, by = H * (W < 520 ? .8 : .83), X = l => bx + (l - 380) / 380 * bw; g.fillStyle = '#12152A'; g.beginPath(); g.roundRect(bx, by, bw, 36, 8); g.fill(); if (lab.on('cont')) { const G = g.createLinearGradient(bx, 0, bx + bw, 0); [['#6E3BE8', 0], ['#2F62F0', .2], ['#1FB5C6', .32], ['#23A455', .42], ['#E8D400', .54], ['#FF8A1F', .62], ['#E5352B', .75], ['#7A1414', 1]].forEach(q => G.addColorStop(q[1], q[0])); g.fillStyle = G; g.beginPath(); g.roundRect(bx, by, bw, 36, 8); g.fill(); }
      if (em) seen.forEach(l => { if (l > 380 && l < 760) { pen.line(g, X(l), by + 1, X(l), by + 35, rgb(l), 5); if (lab.on('lam')) pen.text(g, l.toFixed(0) + ' nm', X(l), by - 12, { align: 'center', size: 13, w: 700, color: rgb(l) }); } });
      pen.text(g, '紫', bx, by + 50, { size: 13, w: 700, color: C.muted }); pen.text(g, '紅', bx + bw, by + 50, { align: 'right', size: 13, w: 700, color: C.muted });
    },
    readouts: () => lab.p.mode === 'emit' ? [['能階差', last ? last.E.toFixed(2) + ' eV' : '—', C.brand, 'dR'], ['光的波長', last ? last.l.toFixed(0) + ' nm' : '—', '#C2491A', 'lR'], ['看到的光', last ? last.l > 760 ? '紅外線' : last.l < 380 ? '紫外線' : last.l > 620 ? '紅光' : last.l > 570 ? '黃光' : last.l > 480 ? '藍綠光' : '紫光' : '—', C.blue, 'kR']] : [],
    describe: () => `${AT[lab.p.el][0]}原子，電子在第 ${at} 層。`,
  });
  return lab;
};
;
/* js/labs/coulomb.js */
/*
 * 第 1 關：靜電力。拖曳乙球改變距離，調電量。
 * 模型：庫侖定律 F = k·q₁q₂/r²。畫面用相對單位：兩球各帶 1 份電、相距 1 格時，力記為 36 單位。
 */
WL.labs.coulomb = () => {
  const { C, pen, clamp } = WL; let t = 0, geo;
  const lab = {
    note: '電量和距離都用「份」和「格」表示，力也用相對單位，方便看出倍數關係。箭頭越長，代表力越大。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { q1: 1, q2: 1, r: 2, o: null }, seen: {},
    controls: [
      { key: 'r', type: 'range', label: '兩球的距離 r', min: 1, max: 6, step: .5, unit: '格', color: C.blue },
      { key: 'q1', type: 'range', label: '甲球的電量', min: -4, max: 4, step: 1, color: C.orange, fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' 份' },
      { key: 'q2', type: 'range', label: '乙球的電量', min: -4, max: 4, step: 1, color: C.orange, fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' 份' },
    ],
    F: () => 36 * Math.abs(lab.p.q1 * lab.p.q2) / lab.p.r ** 2,
    kind: () => { const s = lab.p.q1 * lab.p.q2; return s > 0 ? 'push' : s < 0 ? 'pull' : 'none'; },
    update(dt) { t += dt; },
    draw(g, W, H) {
      const s = W < 520, cy = H * (s ? .52 : .47), u = W * (s ? .1 : .095), x1 = lab.see && !lab.on('dist') ? W / 2 - lab.p.r * u / 2 : W * (s ? .31 : .24), x2 = x1 + lab.p.r * u, F = lab.F(), k = lab.kind();
      geo = { x1, x2, cy, u };
      if (lab.see && lab.on('orig') && lab.p.o) {       // 上方淡淡的一排：改變以前的樣子，拿來對照
        const [a, b, r] = lab.p.o, yo = s ? Math.max(H * .27, 98) : H * .19 + 22, X1 = x1, X2 = x1 + r * u, f0 = 36 * Math.abs(a * b) / r ** 2, d = a * b > 0 ? 1 : -1, l = Math.max(10, Math.min(f0 * (s ? 2.1 : 3), X1 - 30)); g.globalAlpha = .55; pen.line(g, X1, yo, X2, yo, C.line, 2, [4, 6]);
        [[X1, a, -1, '#B23F12'], [X2, b, 1, '#1F3AA8']].forEach(([X, q, k, c]) => { pen.arrow(g, X + k * d * 13, yo, X + k * d * (13 + l), yo, c, 4); pen.dot(g, X, yo, 13, q > 0 ? '#FF9A6B' : '#7D9BF2', '#fff'); pen.text(g, q > 0 ? '+' : '−', X, yo, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); }); g.globalAlpha = 1;
        pen.text(g, `原本：${Math.abs(a)} 份和 ${Math.abs(b)} 份，隔 ${r} 格，力 ${f0}`, (X1 + X2) / 2, yo - (s ? 23 : 26), { align: 'center', size: s ? 12 : 14, w: 700, color: C.muted });
      }
      pen.line(g, x1, cy, x2, cy, C.line, 2, [4, 6]);
      const ball = (x, q, name) => {
        const R = s ? 15 + Math.abs(q) * 2 : 24 + Math.abs(q) * 2.5, nx = x2 - x1 < 76 ? (x === x1 ? -14 : 14) : 0, j = k === 'none' ? 0 : Math.sin(t * 9 + x) * Math.min(1.6, F / 20);
        pen.shadow(g, x, cy + R + 12, R * 1.1, 7);
        const c = q > 0 ? ['#FFC9A8', '#FF793F', '#B8431A'] : q < 0 ? ['#BBD0FF', '#395FE9', '#1F3AA8'] : ['#F1F3F9', '#C3CADC', '#8791AC'], G = g.createRadialGradient(x - R * .35, cy - R * .4, R * .1, x, cy, R); G.addColorStop(0, c[0]); G.addColorStop(.6, c[1]); G.addColorStop(1, c[2]);
        g.beginPath(); g.arc(x + j, cy, R, 0, 7); g.fillStyle = G; g.fill(); g.lineWidth = 2; g.strokeStyle = c[2]; g.stroke();
        pen.text(g, q > 0 ? '+' : q < 0 ? '−' : '0', x + j, cy + 1, { align: 'center', size: s ? 20 : 26, w: 800, color: '#fff', halo: false });
        pen.text(g, `${name}　${q > 0 ? '+' : q < 0 ? '−' : ''}${Math.abs(q)}`, x + nx, cy - R - 18, { align: 'center', size: 15, w: 700 }); return R;
      };
      const R1 = ball(x1, lab.p.q1, '甲'), R2 = ball(x2, lab.p.q2, '乙');
      if (lab.on('arr') && F) {
        // 力作用在球上：箭頭從球的邊緣出發，長度和力成正比（太小時畫成最短 10 px，才看得到）
        const k1 = s ? 2.1 : 3, max = x1 - R1 - 12, L = Math.max(10, Math.min(F * k1, max)), d = k === 'push' ? 1 : -1, over = d < 0 && 2 * L > x2 - x1 - R1 - R2, o = over ? 9 : 0;
        pen.arrow(g, x1 - d * R1, cy - o, x1 - d * (R1 + L), cy - o, '#B23F12', 6); pen.arrow(g, x2 + d * R2, cy + o, x2 + d * (R2 + L), cy + o, '#1F3AA8', 6);
        if (F * k1 > max) pen.text(g, '（箭頭太長，只畫一部分）', W / 2, cy + 84, { align: 'center', size: 13, color: C.muted });
        if (lab.on('Fv')) { const v = F.toFixed(F < 10 && F % 1 ? 1 : 0), near = x2 - x1 < 76; pen.text(g, `甲受力 ${v}`, x1 - (near ? 16 : 0), cy + 60, { align: 'center', size: 14, w: 700, color: '#B23F12' }); pen.text(g, `乙受力 ${v}`, x2 + (near ? 16 : 0), cy + 60, { align: 'center', size: 14, w: 700, color: '#1F3AA8' }); }
      }
      if (lab.on('dist')) { const y = H - 34; pen.dim(g, x1, y, x2, y, `r = ${lab.p.r} 格`, C.muted, { side: -14 }); for (let i = 0; i <= 6; i++) { const X = x1 + i * u; if (X < W - 8) pen.line(g, X, y + 8, X, y + 15, '#A9B2CC', 2); } }
      if (lab.on('kind') && k !== 'none') pen.pill(g, k === 'push' ? '互相排斥' : '互相吸引', lab.on('orig') && lab.see ? (x1 + x2) / 2 : W / 2, lab.on('orig') && lab.see ? cy + 84 : s ? 74 : 92, k === 'push' ? C.orange : C.blue, k === 'push' ? C.ink : '#fff', 16);
    },
    hover: (x, y) => geo && Math.hypot(x - geo.x2, y - geo.cy) < 46 && (!lab.see || lab.on('drag')),
    down(x, y) { return lab.hover(x, y); },
    move(x) { lab.p.r = clamp(Math.round((x - geo.x1) / geo.u * 2) / 2, 1, 6); },
    readouts: () => [['距離 r', lab.p.r + ' 格', C.blue, 'r'], ['兩球電量相乘', Math.abs(lab.p.q1 * lab.p.q2) + '', '#C2491A', 'qq'], ['靜電力大小', lab.F().toFixed(lab.F() % 1 ? 1 : 0) + ' 單位', C.brand, 'F']],
    describe: () => `甲球 ${lab.p.q1} 份電、乙球 ${lab.p.q2} 份電，相距 ${lab.p.r} 格，${{ push: '互相排斥', pull: '互相吸引', none: '沒有作用力' }[lab.kind()]}。`,
  };
  return lab;
};
;
/* js/labs/graph.js */
/*
 * 第 2 關：v–t 圖。上面是水宮鳥的車，下面同步畫出速度對時間的圖。
 * 模型：等加速度直線運動 v = v₀ + at、x = v₀t + ½at²。
 */
WL.labs.graph = () => {
  const { C, pen, clamp } = WL, T = 8, VT = 12, VB = -6; let geo, run = true;
  const lab = {
    note: '水宮鳥每過 1 秒就下一顆蛋，蛋留在當時的位置。跑出畫面就停。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { v0: 4, a: 0, t: 0, T: 8, xm: 40, still: false }, seen: {},
    controls: [
      { key: 'v0', type: 'range', label: '一開始的速度', min: -4, max: 10, step: 1, unit: 'm/s', color: C.orange },
      { key: 'a', type: 'range', label: '加速度 a', min: -4, max: 4, step: .5, unit: 'm/s²', color: C.brand },
      { key: 't', type: 'range', label: '時間 t', min: 0, max: 8, step: .1, unit: '秒', color: C.blue },
      { key: 'go', type: 'button', label: '出發', act: l => l.go() },
    ],
    v: t => lab.p.v0 + lab.p.a * t, x: t => lab.p.v0 * t + .5 * lab.p.a * t * t,
    ok: t => t <= lab.p.T + 1e-9 && lab.x(t) <= lab.p.xm + .01 && lab.x(t) >= -5 && lab.v(t) <= VT && lab.v(t) >= VB,
    go() { lab.p.t = 0; run = true; },
    reset() { run = !lab.p.still; },
    onParam(k) { if (k.includes('t')) { run = false; while (lab.p.t > 0 && !lab.ok(lab.p.t)) lab.p.t = +(lab.p.t - .1).toFixed(1); } else if (k.includes('v0') || k.includes('a')) { if (!lab.p.still) lab.go(); else lab.onParam(['t']); } },
    done: () => !run && lab.p.t > .5,
    update(dt) { if (!run) return; const n = lab.p.t + dt; if (!lab.ok(n)) { run = false; lab.p.t = Math.round(lab.p.t * 10) / 10; lab.seen.end = true; return; } lab.p.t = n; },
    draw(g, W, H) {
      const XM = lab.p.xm, st = XM < 40 ? 4 : 10, s = W < 520, pad = s ? 40 : 58, gr = lab.on('graph'), ry = gr ? H * .335 : H * .6, X = x => pad + (x + 4) / (XM + 4) * (W - pad - 24), t = lab.p.t;
      // 路面
      g.fillStyle = '#D5DBEE'; g.beginPath(); g.roundRect(10, ry, W - 20, 9, 5); g.fill();
      for (let m = 0; m <= XM; m += st / 2) { pen.line(g, X(m), ry + 9, X(m), ry + (m % st ? 14 : 18), '#8993B0', 2); if (m % st === 0) pen.text(g, m + (m === XM ? ' m' : ''), X(m), ry + 28, { align: 'center', size: 13, color: C.muted }); }
      const car = (x, al, big) => { const q = s ? .72 : 1; g.save(); g.globalAlpha = al; g.translate(X(x), ry); g.scale(q, q); if (big) WL.drawBird(g, Math.abs(lab.v(t)) > 9 ? 'wow' : 'happy', 0, -20, 54); g.fillStyle = big ? C.brand : '#A9A1F2'; g.beginPath(); g.roundRect(-34, -26, 68, 17, 8); g.fill(); [-19, 19].forEach(d => { pen.dot(g, d, -7, 7.5, C.ink); pen.dot(g, d, -7, 2.8, '#fff'); }); g.restore(); };
      // 每過 1 秒下一顆蛋：蛋在前面、車在後面，最新的一顆也看得到
      const egg = (x, d, no) => { const q = s ? .8 : 1.1, y = ry + 5 - d * 34; g.save(); g.translate(x, y); g.scale(q, q); pen.shadow(g, 0, 1, 11, 3); g.beginPath(); g.moveTo(0, -23); g.bezierCurveTo(7, -23, 10, -12, 10, -8); g.bezierCurveTo(10, -2, 5, 1, 0, 1); g.bezierCurveTo(-5, 1, -10, -2, -10, -8); g.bezierCurveTo(-10, -12, -7, -23, 0, -23); g.closePath(); g.fillStyle = '#FFF9E9'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); g.restore(); pen.text(g, no, x, y - 9 * q, { align: 'center', size: s ? 12 : 14, w: 800, halo: false }); };
      car(lab.x(t), 1, true);
      if (lab.on('ghost')) {
        const n = Math.floor(t + 1e-6); for (let k = 0; k <= n; k++) egg(X(lab.x(k)), Math.max(0, 1 - (t - k) / .22) * (run ? 1 : 0), k + '');
        if (lab.see && lab.on('gap')) { const y = ry - (s ? 62 : 92); for (let k = 0; k < n; k++) { const a = X(lab.x(k)), b = X(lab.x(k + 1)); if (Math.abs(b - a) < 20) continue; [a, b].forEach(q => pen.line(g, q, y + 8, q, ry - 24, 'rgba(178,63,18,.28)', 1.5, [3, 4])); pen.dim(g, a, y, b, y, Math.abs(lab.x(k + 1) - lab.x(k)).toFixed(0) + ' m', '#B23F12', { side: -14 }); } }
      }
      const v = lab.v(t); if (lab.on('vel') && Math.abs(v) > .05) { const y = ry - (s ? 12 : 17), x0 = X(lab.x(t)) + Math.sign(v) * (s ? 25 : 35); pen.arrow(g, x0, y, x0 + v * (s ? 6 : 9), y, '#B23F12', 6); }
      if (!gr) return;
      // v–t 圖
      const x0 = pad, x1 = W - 34, y0 = ry + 52, y1 = H - 22, Y = q => y0 + (VT - q) / (VT - VB) * (y1 - y0), TX = q => x0 + q / T * (x1 - x0); geo = { x0, x1, y0, y1, TX };
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      for (let q = VB; q <= VT; q += 2) { pen.line(g, x0, Y(q), x1, Y(q), q ? '#E4E8F5' : '#5B6685', q ? 1 : 2); if (q % 4 === 0) pen.text(g, q + '', x0 - 7, Y(q), { align: 'right', size: 13, color: C.muted }); }
      for (let q = 0; q <= T; q++) { pen.line(g, TX(q), y0, TX(q), y1, '#E4E8F5', 1); if (q) pen.text(g, q + '', TX(q), Y(0) + 13, { align: 'center', size: 13, color: C.muted }); }
      pen.text(g, 'v (m/s)', x0 + 8, y0 + 12, { size: 13, w: 700, color: '#B23F12' }); pen.text(g, 't (秒)', x1 + 4, Y(0) - 14, { align: 'right', size: 13, w: 700, color: C.blue });
      if (lab.on('area')) { g.beginPath(); g.moveTo(TX(0), Y(0)); g.lineTo(TX(0), Y(lab.v(0))); g.lineTo(TX(t), Y(v)); g.lineTo(TX(t), Y(0)); g.closePath(); g.fillStyle = 'rgba(255,200,61,.42)'; g.fill(); }
      if (lab.on('slope') && lab.p.a) { const a = 1, b = 3; if (t >= b - .01) { pen.line(g, TX(a), Y(lab.v(a)), TX(b), Y(lab.v(a)), C.blue, 2.5); pen.line(g, TX(b), Y(lab.v(a)), TX(b), Y(lab.v(b)), '#B23F12', 2.5); if (lab.on('slopeV')) pen.text(g, `過了 ${b - a} 秒`, TX(2), Y(lab.v(a)) + (lab.p.a > 0 ? 14 : -14), { align: 'center', size: 13, w: 700, color: C.blue }); if (lab.on('slopeV')) pen.text(g, `${lab.p.a > 0 ? '多' : '少'}了 ${Math.abs(lab.p.a * 2)}`, TX(b) + 7, (Y(lab.v(a)) + Y(lab.v(b))) / 2, { size: 13, w: 700, color: '#B23F12' }); } }
      pen.line(g, TX(0), Y(lab.v(0)), TX(t), Y(v), C.brand, 4.5); pen.now(g, TX(t), Y(v), Y(0), t); pen.dot(g, TX(t), Y(v), 8, C.orange, '#fff');
    },
    hover: (x, y) => geo && lab.on('graph') && y > geo.y0 && y < geo.y1 && x > geo.x0 - 6 && x < geo.x1 + 6 && (!lab.see || lab.on('drag')),
    down(x, y) { if (!lab.hover(x, y)) return false; lab.move(x); return true; },
    move(x) { lab.p.t = clamp(Math.round((x - geo.x0) / (geo.x1 - geo.x0) * T * 10) / 10, 0, T); lab.onParam(['t']); },
    readouts: () => { const t = lab.p.t; return [['時間 t', t.toFixed(1) + ' 秒', C.blue, 't'], ['速度 v', lab.v(t).toFixed(1).replace('-', '−') + ' m/s', '#C2491A', 'v'], ['離起點', lab.x(t).toFixed(1).replace('-', '−') + ' m', C.brand, 'x']]; },
    describe: () => `第 ${lab.p.t.toFixed(1)} 秒，速度 ${lab.v(lab.p.t).toFixed(1)} 公尺每秒，離起點 ${lab.x(lab.p.t).toFixed(1)} 公尺。`,
  };
  return lab;
};
;
/* js/labs/force.js */
/*
 * 第 3 關：力與加速度。推車、改質量，看每一秒的速率怎麼變；另有兩人互推的模式。
 * 模型：a = 合力 / m；動摩擦力固定 2 N，方向和運動相反。互推時兩人受力等大反向，作用 0.5 秒（畫面放慢 4 倍）。
 */
WL.labs.force = () => {
  const { C, pen, clamp } = WL, TM = 4, FR = 2, PF = 6, PT = .5; let t = 0, x = 0, v = 0, rec = [], hold = 0;
  const lab = {
    note: '每次實驗跑 4 秒，下面的長條是每一秒的速率。摩擦力打開時固定是 2 N。為了好算，只算箱子的質量，車和水宮鳥當作沒有重量。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { R: 4, L: 0, m: 2, v0: 0, fric: false, mode: 'cart', m1: 1, m2: 2, hold: false }, seen: {},
    controls: [
      { key: 'R', type: 'range', label: '向右的力', min: 0, max: 20, step: 1, unit: 'N', color: C.orange },
      { key: 'L', type: 'range', label: '向左的力', min: 0, max: 20, step: 1, unit: 'N', color: C.blue },
      { key: 'm', type: 'range', label: '車子的質量 m', min: 1, max: 4, step: 1, unit: 'kg', color: C.brand },
      { key: 'v0', type: 'range', label: '一開始的速度', min: 0, max: 6, step: 1, unit: 'm/s', color: C.brand },
      { key: 'fric', type: 'toggle', label: '地面有摩擦' },
      { key: 'm2', type: 'range', label: '右邊的人的質量', min: 1, max: 4, step: 1, unit: '份', teach: true },
      { key: 'go', type: 'button', label: '再跑一次', act: l => l.go() },
    ],
    net: () => lab.p.R - lab.p.L,
    acc() { let F = lab.net(); if (lab.p.fric) { if (Math.abs(v) > .02) F -= Math.sign(v) * FR; else F = Math.abs(F) <= FR ? 0 : F - Math.sign(F) * FR; } return F / lab.p.m; },
    go() { hold = 0; t = 0; x = 0; v = lab.p.v0; rec = [v]; },
    reset() { lab.go(); }, onParam() { lab.go(); },
    speed: () => v, over: () => t >= (lab.p.mode === 'pair' ? 2.2 : TM) - 1e-6,   // 留一點餘裕，避免浮點誤差讓時間永遠差一點點
    update(dt) {
      // 互推：推的那一刻放慢 4 倍，滑開後停一下再重播，讓人看清楚力出現的時間
      if (lab.p.mode === 'pair') { if (t >= 2.4 - 1e-6) { hold += dt; if (hold > 1.2) lab.go(); return; } if (lab.p.hold && t >= PT * .5) return; if (t < PT) dt *= .25; }
      const end = lab.p.mode === 'pair' ? 2.4 : TM; if (t >= end - 1e-6) return; const n = 4, h = Math.min(dt, end - t) / n;
      for (let i = 0; i < n; i++) { const a = lab.acc(), v1 = v + a * h; if (lab.p.fric && v && Math.sign(v1) !== Math.sign(v) && Math.abs(lab.net()) <= FR) v = 0; else v = v1; x += v * h; t += h; }
      if (lab.p.mode === 'cart' && Math.floor(t + 1e-6) >= rec.length) rec.push(v - lab.acc() * (t - rec.length) * (v ? 1 : 0));
    },
    draw(g, W, H) {
      if (lab.p.mode === 'pair') return lab.pair(g, W, H);
      const s = W < 520, gy = H * (lab.on('bars') ? .5 : .62), cx = W * (s ? .5 : .46), sc = 34;
      g.fillStyle = lab.p.fric ? '#D9CDBB' : '#CFE4FF'; g.fillRect(0, gy, W, H * .06); pen.line(g, 0, gy, W, gy, lab.p.fric ? '#A08B6C' : '#8DB6EE', 3);
      const off = ((x * sc) % 60 + 60) % 60; for (let q = -off - 60; q < W + 60; q += 60) { lab.p.fric ? [0, 18, 37].forEach((d, i) => pen.dot(g, q + d, gy + 9 + (i % 2) * 7, 2.6, '#A08B6C')) : pen.line(g, q, gy + 12, q + 26, gy + 12, '#fff', 3); }
      pen.text(g, lab.p.fric ? '有摩擦的地面' : '光滑的冰面', s ? W - 14 : 16, gy + H * .06 + 15, { align: s ? 'right' : 'left', size: 13, color: C.muted });
      // 車：貨物數 = 質量
      const cw = s ? 104 : 132, by = gy - 14; g.fillStyle = '#4133C4'; g.beginPath(); g.roundRect(cx - cw / 2, by - 16, cw, 15, 6); g.fill();
      [-.32, .32].forEach(k => { const X = cx + k * cw; pen.dot(g, X, gy - 8, 9, C.ink); const th = x * sc / 9; pen.line(g, X - 5 * Math.cos(th), gy - 8 - 5 * Math.sin(th), X + 5 * Math.cos(th), gy - 8 + 5 * Math.sin(th), '#fff', 2.5); });
      for (let i = 0; i < lab.p.m; i++) { const bz = s ? 29 : 36, X = cx - cw / 2 + (s ? 3 : 8) + (i % 2) * (bz + 2), Y = by - 48 - Math.floor(i / 2) * 32; const G = g.createLinearGradient(X, Y, X, Y + 30); G.addColorStop(0, '#FFC79C'); G.addColorStop(1, '#F07F45'); g.fillStyle = G; g.strokeStyle = '#A84A1C'; g.lineWidth = 1.6; g.beginPath(); g.roundRect(X, Y, bz, 30, 5); g.fill(); g.stroke(); pen.text(g, s ? '1kg' : '1 kg', X + bz / 2, Y + 16, { align: 'center', size: s ? 12 : 13, w: 700, color: '#5E2508', halo: false }); }
      WL.drawBird(g, Math.abs(v) > 7 ? 'wow' : 'happy', cx + cw * (s ? .32 : .27), by - 14, s ? 44 : 60);
      const ay = by - 8, fs = s ? 5.5 : 8; if (lab.p.R) { pen.arrow(g, cx + cw / 2, ay, cx + cw / 2 + 4 + lab.p.R * fs, ay, '#B23F12', 6); pen.text(g, lab.p.R + ' N', cx + cw / 2 + 12, ay - 18, { size: 15, w: 700, color: '#B23F12' }); }
      if (lab.p.L) { pen.arrow(g, cx - cw / 2, ay, cx - cw / 2 - 4 - lab.p.L * fs, ay, '#1F3AA8', 6); pen.text(g, lab.p.L + ' N', cx - cw / 2 - 12, ay - 18, { align: 'right', size: 15, w: 700, color: '#1F3AA8' }); }
      if (lab.p.fric && Math.abs(v) > .02 && lab.on('fr')) { const d = -Math.sign(v); pen.arrow(g, cx + d * cw * .39, gy - 1, cx + d * (cw * .39 + 4 + FR * fs), gy - 1, '#7A5A2E', 6); pen.text(g, '摩擦力 2 N', cx + d * (cw * .39 + 12 + FR * fs), gy - 4, { align: d < 0 ? 'right' : 'left', size: 13, w: 700, color: '#7A5A2E' }); }
      if (lab.on('net')) { const F = lab.net(); pen.pill(g, F ? `合力 ${Math.abs(F)} N ${F > 0 ? '→' : '←'}` : '合力 0', s ? W - 74 : W / 2, s ? 76 : 92, F ? C.orange : C.ink, F ? C.ink : '#fff', 16); }
      if (!lab.on('bars')) return;
      // 每秒速率長條
      const y1 = H - 30, y0 = H * .645, bw = Math.min(64, (W - 90) / 6), bx = (W - 5 * bw - 4 * 14) / 2, mx = 16; pen.line(g, bx - 14, y1, bx + 5 * bw + 70, y1, '#8993B0', 2);
      if (lab.see && lab.on('was')) for (let i = 0; i <= TM; i++) { const h = Math.min(1, lab.p.v0 / mx) * (y1 - y0); g.setLineDash([5, 5]); g.strokeStyle = '#5B6685'; g.lineWidth = 2; g.beginPath(); g.roundRect(bx + i * (bw + 14), y1 - h, bw, h, [7, 7, 0, 0]); g.stroke(); g.setLineDash([]); }
      for (let i = 0; i <= TM; i++) { const X = bx + i * (bw + 14), r = rec[i]; pen.text(g, i + ' 秒', X + bw / 2, y1 + 14, { align: 'center', size: 13, color: C.muted }); if (r == null) continue; const h = Math.min(1, Math.abs(r) / mx) * (y1 - y0); g.fillStyle = i === rec.length - 1 ? C.orange : C.brandSoft; g.beginPath(); g.roundRect(X, y1 - Math.max(3, h), bw, Math.max(3, h), [7, 7, 0, 0]); g.fill(); pen.text(g, Math.abs(r).toFixed(1), X + bw / 2, y1 - Math.max(3, h) - 12, { align: 'center', size: 14, w: 700 }); }
      pen.text(g, '每秒的速率 (m/s)', bx - 14, y0 - 6, { size: 13, w: 700, color: C.muted });
    },
    pair(g, W, H) {
      const gy = H * .62, cx = W / 2, { m1, m2 } = lab.p, k = Math.min(t, PT), xs = m => .5 * PF / m * k * k + (t > PT ? PF / m * PT * (t - PT) : 0), u = Math.min(W * .042, 34), a = cx - 46 - xs(m1) * u, b = cx + 46 + xs(m2) * u, sz = m => 64 + m * 16;
      g.fillStyle = '#CFE4FF'; g.fillRect(0, gy, W, H * .07); pen.line(g, 0, gy, W, gy, '#8DB6EE', 3); pen.text(g, '光滑的冰面', 16, gy + H * .07 + 15, { size: 13, color: C.muted });
      const push = t < PT; WL.drawBird(g, push ? 'oops' : 'wow', a, gy, sz(m1)); WL.drawBird(g, push ? 'oops' : 'happy', b, gy, sz(m2));
      pen.text(g, `${m1} 份重`, a, gy - sz(m1) - 8, { align: 'center', size: 14, w: 700 }); pen.text(g, `${m2} 份重`, b, gy - sz(m2) - 8, { align: 'center', size: 14, w: 700 });
      // 力只在互推的時候存在，畫在各自的身上；分開之後就沒有了
      if (push && lab.on('pairF')) [[a, m1, -1, '#B23F12', '左邊受到的力'], [b, m2, 1, '#1F3AA8', '右邊受到的力']].forEach(([X, m, d, col, name]) => { const y = gy - sz(Math.min(m1, m2)) * .42, x0 = X + d * sz(m) * .4, l = Math.min(84, W * .24); pen.arrow(g, x0, y, x0 + d * l, y, col, 7); pen.text(g, name, x0 + d * 4, y - 20, { align: d < 0 ? 'right' : 'left', size: 13, w: 700, color: col }); });
      if (!push && lab.on('pairV')) { pen.text(g, `${(PF / m1 * PT).toFixed(1)} m/s`, a, gy - 34 - sz(m1), { align: 'center', size: 15, w: 700, color: '#B23F12' }); pen.text(g, `${(PF / m2 * PT).toFixed(1)} m/s`, b, gy - 34 - sz(m2), { align: 'center', size: 15, w: 700, color: '#1F3AA8' }); }
      if (push) pen.pill(g, '互推！', cx, gy - 150, C.yellow, C.ink, 16);
    },
    readouts: () => lab.p.mode === 'pair' ? [] : [['合力', Math.abs(lab.net()) + ' N' + (lab.net() ? (lab.net() > 0 ? '（向右）' : '（向左）') : ''), '#C2491A', 'netR'], ['加速度 a', (lab.p.fric ? lab.acc() : lab.net() / lab.p.m).toFixed(1).replace('-', '−') + ' m/s²', C.brand, 'aR'], ['現在速率', Math.abs(v).toFixed(1) + ' m/s', C.blue, 'vR']],
    describe: () => lab.p.mode === 'pair' ? '兩個人在冰上互推。' : `質量 ${lab.p.m} 公斤的車，向右 ${lab.p.R} 牛頓、向左 ${lab.p.L} 牛頓，速率 ${Math.abs(v).toFixed(1)} 公尺每秒。`,
  };
  return lab;
};
;
/* js/labs/orbit.js */
/*
 * 第 4 關：行星軌道。
 * 模型：克卜勒橢圓軌道（以克卜勒方程求位置），週期 T = a^1.5（a 用地球軌道半徑、T 用年）。關掉引力後以當時的速度直線前進。
 */
WL.labs.orbit = () => {
  const { C, pen } = WL, YR = 1.7, FA = .12; let M = 0, yr = 0, free = null, laps = 0;
  const E = (m, e) => { let u = m + e * Math.sin(m); for (let i = 0; i < 9; i++) u -= (u - e * Math.sin(u) - m) / (1 - e * Math.cos(u)); return u; };
  const lab = {
    note: '畫面中的星球大小沒有按比例。1 格代表地球到太陽的距離，時間以地球繞一圈為 1 年。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { a: 2.5, e: .5, grav: true, sect: false, earth: false }, seen: {},
    controls: [
      { key: 'a', type: 'range', label: '軌道半徑', min: 1, max: 4, step: .5, unit: '格', color: C.brand },
      { key: 'e', type: 'range', label: '軌道有多扁', min: 0, max: .7, step: .05, color: C.orange, fmt: v => v === 0 ? '正圓' : v < .3 ? '有點扁' : v < .55 ? '扁' : '很扁' },
      { key: 'sect', type: 'toggle', label: '顯示相同時間掃過的面積' },
      { key: 'grav', type: 'toggle', label: '太陽的引力' },
    ],
    T: () => Math.pow(lab.p.a, 1.5), ratio: () => (1 + lab.p.e) / (1 - lab.p.e),
    pos(m) { const { a, e } = lab.p, u = E(m, e); return [a * (Math.cos(u) - e), a * Math.sqrt(1 - e * e) * Math.sin(u)]; },
    reset() { M = lab.p.M0 || 0; yr = 0; free = null; laps = 0; }, onParam(k) { if (k.includes('a') || k.includes('e')) { M = 0; yr = 0; laps = 0; } if (k.includes('grav')) { if (!lab.p.grav) { const d = 1e-3, p = lab.pos(M), q = lab.pos(M + d), w = 2 * Math.PI / lab.T() / d; free = { p, v: [(q[0] - p[0]) * w, (q[1] - p[1]) * w], t: 0 }; } else free = null; } },
    r: () => Math.hypot(...lab.pos(M)), laps: () => laps, flying: () => free ? free.t : 0,
    /** 三角形累加計算掃過的面積 */
    area(m0) { let s = 0; const n = 60; for (let i = 0; i < n; i++) { const p = lab.pos(m0 + 2 * Math.PI * FA * i / n), q = lab.pos(m0 + 2 * Math.PI * FA * (i + 1) / n); s += Math.abs(p[0] * q[1] - p[1] * q[0]) / 2; } return s; },
    update(dt) { if (free) { free.t += dt; return; } const y = dt / YR; yr += y; M += 2 * Math.PI * y / lab.T(); if (M > 2 * Math.PI) { M -= 2 * Math.PI; laps++; } },
    draw(g, W, H) {
      const s = W < 520, sc = Math.min(W * .46, H * .44) / 4.05, { a, e } = lab.p, cx = W / 2 + (a * e) * sc * .55, cy = H * .53, X = p => cx + p[0] * sc, Y = p => cy - p[1] * sc;
      g.fillStyle = '#171B3A'; g.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { const q = (i * 7919) % 997 / 997, z = (i * 104729) % 991 / 991; pen.dot(g, q * W, z * H, i % 9 === 0 ? 1.8 : 1, 'rgba(255,255,255,.55)'); }
      if (lab.on('ref') && !(a === 1 && e === 0)) { g.beginPath(); g.arc(cx, cy, sc, 0, 7); g.strokeStyle = 'rgba(120,190,255,.6)'; g.lineWidth = 1.6; g.setLineDash([4, 6]); g.stroke(); g.setLineDash([]); const th = 2 * Math.PI * yr; pen.dot(g, cx + sc * Math.cos(th), cy - sc * Math.sin(th), 7, '#6FC0FF', '#fff'); pen.text(g, '地球', cx + sc * Math.cos(th) + 12, cy - sc * Math.sin(th) - 12, { size: 13, color: '#BFE2FF', halo: false, align: Math.cos(th) < -.2 ? 'right' : 'left' }); }
      const sec = (m0, col, lbl) => { g.beginPath(); g.moveTo(cx, cy); for (let i = 0; i <= 50; i++) { const p = lab.pos(m0 + 2 * Math.PI * FA * i / 50); g.lineTo(X(p), Y(p)); } g.closePath(); g.fillStyle = col; g.fill(); const m = lab.pos(m0 + Math.PI * FA), k = m0 < 1 ? 1.32 : .62; m0 < 1; pen.text(g, lbl, m0 < 0 ? X(m) + 12 : cx + m[0] * sc * k, cy - m[1] * sc * k - (m0 < 0 ? 12 : 0), { align: m0 < 0 ? 'left' : 'center', size: 14, w: 700, color: '#fff', halo: false }); };
      if (lab.p.sect) { sec(-Math.PI * FA, 'rgba(255,121,63,.75)', lab.on('areaV') ? `面積 ${lab.area(-Math.PI * FA).toFixed(2)}` : '甲'); sec(Math.PI * (1 - FA), 'rgba(110,160,255,.75)', lab.on('areaV') ? `面積 ${lab.area(Math.PI * (1 - FA)).toFixed(2)}` : '乙'); }
      g.beginPath(); for (let i = 0; i <= 140; i++) { const u = i / 140 * 2 * Math.PI, p = [a * (Math.cos(u) - e), a * Math.sqrt(1 - e * e) * Math.sin(u)]; i ? g.lineTo(X(p), Y(p)) : g.moveTo(X(p), Y(p)); } g.strokeStyle = '#A59BFF'; g.lineWidth = 2.4; g.stroke();
      if (lab.p.earth) { const Q = g.createRadialGradient(cx - 12, cy - 12, 4, cx, cy, 38); Q.addColorStop(0, '#D9F0FF'); Q.addColorStop(.4, '#4C9BFF'); Q.addColorStop(1, '#1B3F9E'); pen.dot(g, cx, cy, 36, Q); pen.text(g, '地球', cx, cy, { align: 'center', size: 15, w: 700, color: '#fff', halo: false }); } else {
      const G = g.createRadialGradient(cx, cy, 2, cx, cy, 34); G.addColorStop(0, '#FFF6C8'); G.addColorStop(.45, '#FFC83D'); G.addColorStop(.6, 'rgba(255,170,50,.45)'); G.addColorStop(1, 'rgba(255,170,50,0)'); pen.dot(g, cx, cy, 34, G); if (lab.on('sun')) pen.text(g, '太陽', cx, cy + 34, { align: 'center', size: 13, color: '#FFE39A', halo: false }); }
      if (lab.on('mid') && e) { const c = [-a * e, 0]; pen.line(g, X(c) - 6, cy - 6, X(c) + 6, cy + 6, '#fff', 2); pen.line(g, X(c) - 6, cy + 6, X(c) + 6, cy - 6, '#fff', 2); pen.text(g, '橢圓中心', X(c), cy - 22, { align: 'center', size: 13, color: '#fff', halo: false }); }
      if (lab.on('ends') && e) { const p = [a * (1 - e), 0], q = [-a * (1 + e), 0]; pen.dot(g, X(p), cy, 5, '#FF9A6B'); pen.dot(g, X(q), cy, 5, '#8DB8FF'); pen.text(g, '近日點', X(p) + 10, cy + 18, { size: 13, w: 700, color: '#FFB48F', halo: false }); pen.text(g, '遠日點', X(q) + (s ? 6 : -10), cy + 18, { align: s ? 'left' : 'right', size: 13, w: 700, color: '#B9D3FF', halo: false }); }
      let p, vv; if (free) { p = [free.p[0] + free.v[0] * free.t / YR, free.p[1] + free.v[1] * free.t / YR]; vv = free.v; pen.line(g, X(free.p), Y(free.p), X(p), Y(p), '#fff', 2, [5, 6]); } else { p = lab.pos(M); const q = lab.pos(M + .001), w = 2 * Math.PI / lab.T() / .001; vv = [(q[0] - p[0]) * w, (q[1] - p[1]) * w]; }
      if (lab.on('grav') && !free) { const r = Math.hypot(...p), L = Math.min(r * sc - 40, 170 / r ** 2 + 34); pen.arrow(g, X(p), Y(p), X(p) - p[0] / r * L, Y(p) + p[1] / r * L, '#FF9A6B', 4); pen.text(g, '引力', X(p) - p[0] / r * (L * .5) - p[1] / r * 26, Y(p) + p[1] / r * (L * .5) - p[0] / r * 26, { align: 'center', size: 13, w: 700, color: '#FFB48F', halo: false }); }
      if (lab.see && lab.on('vel') && lab.on('ref') && a > 1) { const th = 2 * Math.PI * yr, V = 2 * Math.PI, x = cx + sc * Math.cos(th), y = cy - sc * Math.sin(th), l = 12 + V * 9; pen.arrow(g, x - Math.sin(th) * 12, y - Math.cos(th) * 12, x - Math.sin(th) * l, y - Math.cos(th) * l, '#7FE0C8', 5); }
      if (lab.on('vel')) { const V = Math.hypot(...vv), q = 20 / V; pen.arrow(g, X(p) + vv[0] * q, Y(p) - vv[1] * q, X(p) + vv[0] * (q + 9), Y(p) - vv[1] * (q + 9), '#7FE0C8', 5); }
      WL.drawBird(g, free ? 'wow' : 'happy', X(p), Y(p) + 20, 42);
      if (lab.on('clock')) pen.pill(g, `${yr.toFixed(1)} 年・繞了 ${laps} 圈`, W / 2, H - 26, '#fff', C.ink, 15);
    },
    readouts: () => [['軌道半徑', lab.p.a + ' 格', C.brand, 'aR'], ['繞一圈', lab.T().toFixed(2) + ' 年', C.blue, 'TR'], ['近日點速率是遠日點的', lab.ratio().toFixed(2) + ' 倍', '#C2491A', 'ratio']],
    describe: () => `行星軌道半徑 ${lab.p.a} 格，週期 ${lab.T().toFixed(2)} 年，${lab.p.grav ? '受太陽引力繞行' : '沒有引力，直線飛離'}。`,
  };
  return lab;
};
;
/* js/labs/induct.js */
/*
 * 第 5 關：電與磁。wire 模式看電流周圍的磁針；coil 模式把磁鐵推進、拉出線圈。
 * 模型：穿過線圈的磁場 Φ ∝ 1/(1+d²)^1.5，感應電流 ∝ −ΔΦ/Δt；只看定性的方向與大小。
 */
WL.labs.induct = () => {
  const { C, pen, clamp } = WL, OUT = -2.9; let needle = 0, cur = 0, last = null, anim = null, geo, ang = [], t = 0, peak = 0, acc = 0, flow = 0, walk = null; const TURNS = 5;
  const lab = {
    note: '深色的線在圓筒前面，淺色的線繞到圓筒後面。指針偏左或偏右代表感應電流的兩種方向，偏得越多代表電流越大。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { mode: 'coil', x: OUT, pole: 'N', spd: 'slow', I: 0 }, seen: {}, act: null,
    controls: [
      { key: 'trace', type: 'button', label: '沿著線走一次', teach: true, act: () => { walk = 0; } },
      { key: 'in', type: 'button', label: '把磁鐵推進線圈', act: l => l.go('in') },
      { key: 'out', type: 'button', label: '把磁鐵拉出來', act: l => l.go('out') },
      { key: 'spd', type: 'seg', label: '動作快慢', options: [['slow', '慢慢動'], ['fast', '快速動']] },
      { key: 'pole', type: 'seg', label: '朝向線圈的磁極', options: [['N', 'N 極'], ['S', 'S 極']] },
      { key: 'x', type: 'range', label: '磁鐵的位置', min: OUT, max: 0, step: .1, color: C.blue, fmt: v => v > -.15 ? '在線圈裡' : v < -2.4 ? '離線圈很遠' : '靠近線圈' },
      { key: 'I', type: 'range', label: '導線的電流', min: -4, max: 4, step: 1, color: C.orange, teach: true, fmt: v => v === 0 ? '沒有電流' : (v > 0 ? '流向你 ' : '流入畫面 ') + Math.abs(v) + ' A' },
    ],
    flux: x => (lab.p.pole === 'N' ? 1 : -1) / Math.pow(1 + x * x, 1.5),
    go(k) { lab.p.x = k === 'in' ? OUT : 0; last = lab.flux(lab.p.x); anim = { to: k === 'in' ? 0 : OUT, v: lab.p.spd === 'fast' ? 5.2 : 1.6 }; peak = 0; lab.act = { k, spd: lab.p.spd, pole: lab.p.pole, done: false, sign: 0 }; },
    reset() { needle = cur = peak = 0; anim = null; last = null; lab.act = null; ang = []; walk = null; },
    onParam(k) { if (k.includes('pole')) { last = null; lab.act = null; anim = null; lab.p.x = OUT; } if (k.includes('x')) anim = null; },
    needle: () => needle, moving: () => !!anim, peak: () => peak,
    update(dt) {
      t += dt; if (!dt || lab.p.mode !== 'coil') return;
      if (walk != null && walk < 1) { walk = Math.min(1, walk + dt / 9); if (walk === 1) lab.seen.traced = true; }
      if (anim) { const d = Math.sign(anim.to - lab.p.x) * anim.v * dt; if (Math.abs(anim.to - lab.p.x) <= Math.abs(d)) { lab.p.x = anim.to; anim = null; } else lab.p.x += d; }
      const f = lab.flux(lab.p.x); if (last == null) last = f; const emf = (f - last) / dt; last = f; cur += (emf - cur) * Math.min(1, dt * 16); needle += (clamp(cur * .42, -1.15, 1.15) - needle) * Math.min(1, dt * 14);
      flow += needle * dt * 190;
      if (Math.abs(needle) > Math.abs(peak)) peak = needle; if (Math.abs(needle) > .25) lab.seen.move = true;
      if (lab.act && !anim && !lab.act.done && Math.abs(needle) < .12) { lab.act.done = true; lab.act.sign = Math.sign(peak); lab.act.peak = Math.abs(peak); }
    },
    /** 右手比讚的小圖：大拇指朝上是電流，四指由後往前彎；指尖朝右 */
    hand(g, x, y) {
      g.save(); g.translate(x, y); g.beginPath(); g.roundRect(-78, -84, 156, 164, 18); g.fillStyle = 'rgba(255,255,255,.94)'; g.fill(); g.lineWidth = 2; g.strokeStyle = C.line; g.stroke();
      const sk = '#FFD9B8', ed = '#8E5A34'; g.lineWidth = 2.5; g.strokeStyle = ed; g.fillStyle = sk; g.beginPath(); g.roundRect(6, 0, 34, 52, 10); g.fill(); g.stroke();       // 手掌
      g.beginPath(); g.roundRect(4, -44, 19, 54, 9.5); g.fill(); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-24, -2 + i * 13.5, 46, 14, 7); g.fill(); g.stroke(); }       // 大拇指與四指
      pen.arrow(g, 13, -48, 13, -78, '#B23F12', 5); pen.text(g, '電流', 22, -62, { size: 13, w: 700, color: '#B23F12', halo: false }); g.beginPath(); g.ellipse(-2, 25, 52, 15, 0, 2.7, .75, true); g.strokeStyle = C.brand; g.lineWidth = 3.5; g.stroke(); pen.arrow(g, 26, 37.500, 38, 34, C.brand, 5); pen.text(g, '磁場', -70, 48, { size: 13, w: 700, color: '#4133C4', halo: false }); pen.text(g, '右手', -66, -66, { size: 14, w: 800, halo: false }); g.restore();
    },
    wire(g, W, H) {
      const cx = W / 2, cy = H * .53, I = lab.p.I, R = [Math.min(W, H) * .2, Math.min(W, H) * .36]; if (lab.on('ring') && I) R.forEach((r, k) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = `rgba(57,95,233,${.5 - k * .15})`; g.lineWidth = 2.5; g.setLineDash([7, 7]); g.lineDashOffset = t * 26 * Math.sign(I); g.stroke(); g.setLineDash([]); });
      R.forEach((r, k) => { for (let i = 0; i < 8; i++) { const th = i * Math.PI / 4 + k * .39, x = cx + r * Math.cos(th), y = cy + r * Math.sin(th), b = I * 60 / r, bx = b * Math.sin(th), by = -b * Math.cos(th) - (I ? .12 : 1), to = Math.atan2(by, bx), id = k * 8 + i; if (ang[id] == null) ang[id] = -Math.PI / 2; let d = to - ang[id]; d = Math.atan2(Math.sin(d), Math.cos(d)); ang[id] += d * .12;
        pen.dot(g, x, y, 23, '#fff', '#C6CEE2'); g.save(); g.translate(x, y); g.rotate(ang[id]); g.fillStyle = C.orange; g.beginPath(); g.moveTo(20, 0); g.lineTo(0, -6.5); g.lineTo(0, 6.5); g.fill(); g.fillStyle = '#9AA5C4'; g.beginPath(); g.moveTo(-20, 0); g.lineTo(0, -6.5); g.lineTo(0, 6.5); g.fill(); g.restore(); } });
      if (lab.see && lab.on('dir') && I) { const d = I > 0 ? -1 : 1, r = (R[0] + R[1]) / 2; [[-.9, -.3], [.67, 1.27], [2.24, 2.84], [3.81, 4.41]].forEach(([a, b]) => { const p = d > 0 ? a : b, q = d > 0 ? b : a; g.beginPath(); g.arc(cx, cy, r, p, q, d < 0); g.strokeStyle = C.brand; g.lineWidth = 5; g.stroke(); const x = cx + r * Math.cos(q), y = cy + r * Math.sin(q); pen.arrow(g, x, y, x - Math.sin(q) * d * 20, y + Math.cos(q) * d * 20, C.brand, 6); }); if (W >= 520) pen.pill(g, d < 0 ? '逆時針' : '順時針', W - 78, 112, C.brand, '#fff', 16); }
      if (lab.see && lab.on('hand') && W >= 520) lab.hand(g, W - 92, H - 92);
      const G = g.createRadialGradient(cx - 9, cy - 9, 3, cx, cy, 27); G.addColorStop(0, '#FFD8B8'); G.addColorStop(.6, '#F07F45'); G.addColorStop(1, '#A33B18'); pen.dot(g, cx, cy, 27, G, '#7E2C10');
      if (I > 0) pen.dot(g, cx, cy, 7, '#fff'); else if (I < 0) { pen.line(g, cx - 9, cy - 9, cx + 9, cy + 9, '#fff', 4); pen.line(g, cx - 9, cy + 9, cx + 9, cy - 9, '#fff', 4); }
      pen.text(g, I ? (I > 0 ? '電流朝你流出來' : '電流往畫面裡流') : '導線（從正上方看）', W < 520 ? W - 14 : cx, W < 520 ? H - 20 : cy + 46, { align: W < 520 ? 'right' : 'center', size: 14, w: 700, color: '#8E3413' }); pen.text(g, '橘色是磁針的 N 極', 18, H - 20, { size: 13, color: C.muted });
    },
    draw(g, W, H) {
      if (lab.p.mode === 'wire') return lab.wire(g, W, H);
      const s = W < 520, cx = W * (s ? .69 : .67), cy = H * (s ? .38 : .33), u = W * (s ? .165 : .16), cw = s ? 112 : Math.min(240, W * .26), ch = H * (s ? .26 : .25), mx = cx + lab.p.x * u, mw = s ? 76 : 128, mh = s ? 32 : 44; geo = { cx, cy, u, mx, mw, mh };
      const gx = cx, gy = H * .9, gr = Math.min(H * .24, W * .19), r = ch / 2, pt = cw / TURNS, e = pt * .24, x0 = cx - cw / 2, x1 = cx + cw / 2, tw = pt * .55, eo = pt * .34, lw = s ? 5 : 7.5;
      // 整條電線：A 端 → 繞圓筒 5 圈 → B 端。從左前方看，前半圈往上、後半圈往下
      const path = [], add = (x, y, b, n) => path.push({ x, y, b, n }), my = cy + r + (gy - gr - cy - r) * .42, tx = gr + (s ? 9 : 16);
      const seg = (xa, ya, xb, yb, n) => { const k = Math.max(2, Math.round(Math.hypot(xb - xa, yb - ya) / 5)); for (let i = 0; i < k; i++) add(xa + (xb - xa) * i / k, ya + (yb - ya) * i / k, false, n); };
      seg(gx - tx, gy - 8, gx - tx, my, 0); seg(gx - tx, my, x0, my, 0); seg(x0, my, x0, cy + r, 0);
      for (let i = 0; i <= TURNS * 40; i++) { const th = i / 40 * Math.PI * 2; add(x0 + pt * i / 40 + e * Math.sin(th), cy + r * Math.cos(th), Math.sin(th) < -1e-6, Math.min(TURNS, Math.floor(i / 40) + 1)); }
      seg(x1, cy + r, x1, my, 9); seg(x1, my, gx + tx, my, 9); seg(gx + tx, my, gx + tx, gy - 8, 9); add(gx + tx, gy - 8, false, 9);
      const len = [0]; for (let i = 1; i < path.length; i++) len.push(len[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y)); const L = len[len.length - 1];
      const at = d => { let i = 1; while (i < len.length - 1 && len[i] < d) i++; const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1), p = path[i - 1], q = path[i]; return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, b: q.b, n: q.n }; };
      const run = (back, from, to, col, w) => { g.beginPath(); let pen0 = false; for (let i = 1; i < path.length; i++) { if (path[i].b !== back || len[i] <= from || len[i - 1] >= to) { pen0 = false; continue; } if (!pen0) g.moveTo(path[i - 1].x, path[i - 1].y); g.lineTo(path[i].x, path[i].y); pen0 = true; } g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); g.lineCap = 'butt'; };
      const going = walk != null && walk < 1, wd = going ? walk * L : L;
      const wires = back => { if (going) run(back, 0, L, back ? '#E3E7F1' : '#C3CADC', back ? lw * .7 : lw); if (!back) run(false, 0, wd, '#A84A1C', lw + 2.5); run(back, 0, wd, back ? '#C9713F' : '#F07F45', back ? lw * .72 : lw); };
      const dots = back => { if (Math.abs(needle) < .1 || going) return; const gap = s ? 26 : 38; for (let d = ((flow % gap) + gap) % gap; d < L; d += gap) { const p = at(d); if (p.b !== back) continue; g.globalAlpha = back ? .55 : 1; pen.dot(g, p.x, p.y, s ? 3 : 4.2, '#FFF3B8', back ? '#C98A5F' : '#7E2C10'); } g.globalAlpha = 1; };
      // 透明圓筒：後壁、左邊的開口
      const tl = x0 - tw, tr = x1 + tw, tube = () => { g.beginPath(); g.moveTo(tl, cy - r + 3); g.lineTo(tr, cy - r + 3); g.ellipse(tr, cy, eo, r - 3, 0, -Math.PI / 2, Math.PI / 2); g.lineTo(tl, cy + r - 3); g.ellipse(tl, cy, eo, r - 3, 0, Math.PI / 2, -Math.PI / 2, true); g.closePath(); };
      wires(true); dots(true); tube(); g.fillStyle = 'rgba(226,233,250,.45)'; g.fill(); g.beginPath(); g.ellipse(tl, cy, eo, r - 3, 0, 0, 7); g.fillStyle = 'rgba(170,184,220,.35)'; g.fill(); g.strokeStyle = '#9FACCF'; g.lineWidth = 2; g.stroke();
      // 磁鐵：右端朝向線圈
      const N = lab.p.pole === 'N', half = (x, n) => { const G = g.createLinearGradient(0, cy - mh / 2, 0, cy + mh / 2); n ? (G.addColorStop(0, '#FF9B86'), G.addColorStop(1, '#D43A2B')) : (G.addColorStop(0, '#9DBBFF'), G.addColorStop(1, '#2F56D6')); g.fillStyle = G; g.beginPath(); g.roundRect(x, cy - mh / 2, mw / 2, mh, 6); g.fill(); pen.text(g, n ? 'N' : 'S', x + mw / 4, cy + 1, { align: 'center', size: 20, w: 800, color: '#fff', halo: false }); }; half(mx - mw / 2, !N); half(mx, N);
      tube(); g.fillStyle = 'rgba(236,241,253,.34)'; g.fill(); g.strokeStyle = '#9FACCF'; g.lineWidth = 2; g.stroke();
      wires(false); dots(false);
      const act = Math.abs(needle) > .22;
      if (lab.see && lab.on('flow') && act) { const up = needle > 0; for (let i = 0; i < TURNS; i++) { const X = x0 + pt * (i + .25) + e, a = s ? 9 : 14; pen.arrow(g, X - (up ? 1 : -1) * 2, cy + (up ? a : -a), X + (up ? 1 : -1) * 2, cy - (up ? a : -a) * 1.3, '#7E2C10', s ? 4 : 5.5); } pen.text(g, up ? '前面的線：電流往上' : '前面的線：電流往下', cx, cy - r - 18, { align: 'center', size: s ? 13 : 15, w: 700, color: '#8E3413' }); }
      if (going) { const p = at(wd); g.globalAlpha = p.b ? .6 : 1; pen.dot(g, p.x, p.y, s ? 9 : 12, '#FFD23F', C.ink); g.globalAlpha = 1; pen.pill(g, p.n === 0 ? '從 A 端出發' : p.n === 9 ? '走向 B 端' : `第 ${p.n} 圈：${p.b ? '繞到後面' : '在前面'}`, cx, cy - r - 24, p.b ? '#8A93AD' : C.brand, '#fff', s ? 14 : 16); }
      if (lab.on('face') && act) { const n = needle > 0; pen.dot(g, tl - 30, cy - r + 8, 18, n ? '#D43A2B' : '#2F56D6', '#fff'); pen.text(g, n ? 'N' : 'S', tl - 30, cy - r + 9, { align: 'center', size: 18, w: 800, color: '#fff', halo: false }); }
      if (lab.on('face') && !act && lab.act && lab.act.done) { const n = lab.act.sign > 0, X = tl - 30, y = cy - r + 8; g.globalAlpha = .55; pen.dot(g, X, y, 18, n ? '#D43A2B' : '#2F56D6', '#fff'); pen.text(g, n ? 'N' : 'S', X, y + 1, { align: 'center', size: 18, w: 800, color: '#fff', halo: false }); g.globalAlpha = 1; pen.text(g, '剛才是', X, y - 28, { align: 'center', size: 13, w: 700, color: C.muted }); }
      if (lab.on('force') && act) { const v = lab.act && lab.act.k === 'out' ? 1 : -1; const y = cy + mh / 2 + 24; pen.arrow(g, mx + v * mw / 2, cy, mx + v * (mw / 2 + 56), cy, '#4133C4', 7); pen.text(g, v < 0 ? '線圈把磁鐵往外推' : '線圈把磁鐵往回拉', Math.min(mx + 40, tl - 10), y, { align: 'right', size: 14, w: 700, color: '#4133C4' }); }
      // 檢流計
      [[-1, 'A'], [1, 'B']].forEach(([d, n]) => { pen.dot(g, gx + d * tx, gy - 6, s ? 6 : 8, '#5B6685', '#fff'); if (lab.see && lab.on('ab')) pen.text(g, n, gx + d * (tx + (s ? 12 : 18)), gy - 24, { align: 'center', size: 17, w: 800, color: '#8E3413' }); });
      g.beginPath(); g.arc(gx, gy, gr, Math.PI, 0); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#8993B0'; g.lineWidth = 3; g.stroke();
      for (let k = -4; k <= 4; k++) { const a = -Math.PI / 2 + k * .28; pen.line(g, gx + gr * .8 * Math.cos(a), gy + gr * .8 * Math.sin(a), gx + gr * .92 * Math.cos(a), gy + gr * .92 * Math.sin(a), k ? '#A9B2CC' : C.ink, k ? 2 : 3); }
      if (lab.see && lab.on('mem') && lab.act && Math.abs(peak) > .1) { const q = -Math.PI / 2 + peak; pen.line(g, gx, gy, gx + gr * .74 * Math.cos(q), gy + gr * .74 * Math.sin(q), 'rgba(255,121,63,.55)', 4, [6, 6]); pen.text(g, '剛才偏到這裡', gx + Math.sign(peak) * gr * .62, gy - gr - 14, { align: 'center', size: 13, w: 700, color: '#B23F12' }); }
      const a = -Math.PI / 2 + needle; pen.line(g, gx, gy, gx + gr * .74 * Math.cos(a), gy + gr * .74 * Math.sin(a), C.orange, 4.5); pen.dot(g, gx, gy, 7, C.ink); pen.text(g, '檢流計', gx, gy + 15, { align: 'center', size: 13, w: 700, color: C.muted });
      WL.drawBird(g, act ? 'wow' : 'happy', W * (s ? .16 : .15), H * .93, s ? 70 : 104); if (act && lab.on('say')) pen.text(g, '有電流！', W * (s ? .16 : .15), H * .93 - (s ? 78 : 112), { align: 'center', size: 16, w: 800, color: '#B23F12' });
    },
    hover: (x, y) => lab.p.mode === 'coil' && geo && Math.abs(x - geo.mx) < geo.mw / 2 + 12 && Math.abs(y - geo.cy) < geo.mh && (!lab.see || lab.on('drag')),
    down(x, y) { if (!lab.hover(x, y)) return false; anim = null; geo.dx = x - geo.mx; acc = geo.dx; return true; },
    move(x) { lab.p.x = clamp((x - acc - geo.cx) / geo.u, OUT, 0); },
    readouts: () => lab.p.mode === 'wire' ? [] : [['磁鐵', anim ? '移動中' : lab.p.x > -.15 ? '停在線圈裡' : '停住', C.blue, 'st'], ['感應電流', Math.abs(needle) < .08 ? '沒有' : needle > 0 ? '有，偏右' : '有，偏左', '#C2491A', 'cur']],
    describe: () => lab.p.mode === 'wire' ? `導線電流 ${lab.p.I} 安培，周圍有磁針。` : `磁鐵 ${lab.p.pole} 極朝向線圈，${Math.abs(needle) < .08 ? '沒有感應電流' : '有感應電流'}。`,
  };
  return lab;
};
;
/* js/labs/doppler.js */
/*
 * 第 6 關：都卜勒效應。wave：從上往下看波前；walk：車子不動、換人動，數同樣時間碰到幾個波；pass：救護車從水宮鳥面前開過；star：星系光譜的紅移與藍移。
 * 模型：每隔固定時間送出一圈波，波速固定；前方波長 = λ(1 − u)、後方 = λ(1 + u)，u 是波源速率和波速的比。
 */
WL.labs.doppler = () => {
  const { C, pen, clamp } = WL, c = 130, P = .46, LINES = [434, 486, 656]; const L0 = c * P, TW = 8 * P, WK = { no: [0, 3.5, '站著不動'], to: [-.25, 4.5, '朝車子跑'], away: [.25, 2.5, '離開車子'] }, HIT = { no: 8, to: 10, away: 6 };
  let trials = {}, wt = 0, t = 0, x = 0, rings = [], next = 0, W0 = 700, ac, osc, vol, pitch = 1;
  const lab = {
    note: '聲音的速率由空氣決定，和救護車的快慢無關。波源速率用「聲速的幾分之幾」表示。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { mode: 'wave', u: 0, ear: 'R', sound: false, z: 0, walk: 'no' }, seen: {},
    controls: [
      { key: 'u', type: 'range', label: '波源移動的速度', min: -.6, max: .6, step: .1, color: C.orange, fmt: v => Math.abs(v) < .05 ? '不動' : (v > 0 ? '向右 ' : '向左 ') + Math.abs(v).toFixed(1) + ' 倍聲速' },
      { key: 'ear', type: 'seg', label: '你站在哪一邊聽', options: [['L', '左邊'], ['R', '右邊']] },
      { key: 'sound', type: 'toggle', label: '開啟聲音（請先把音量調小）' },
      { key: 'walk', type: 'seg', label: '你怎麼動（救護車停著）', teach: true, options: [['no', '站著不動'], ['to', '朝車子跑'], ['away', '離開車子']] },
      { key: 'again', type: 'button', label: '再數一次', teach: true, act: l => l.trial() },
      { key: 'z', type: 'range', label: '星系的運動', min: -.1, max: .1, step: .02, teach: true, fmt: v => Math.abs(v) < .01 ? '不動' : v > 0 ? '遠離我們' : '靠近我們' },
    ],
    lamF: () => 1 - lab.p.u, lamB: () => 1 + lab.p.u,
    /** 選定的位置聽到的頻率，和原本的比值 */
    heard: () => 1 / (lab.p.ear === 'R' ? lab.lamF() : lab.lamB()),
    /** walk：重新開始數。人從固定位置出發，8 個週期內依序碰到 8、10、6 個波 */
    trial() { t = 0; wt = 0; x = W0 / 2 - L0 * 2.2; lab.fill(Object.keys(trials)); trials[lab.p.walk] = []; lab.seed(); rings.push({ x, t: 0 }); next = P; },
    hits: k => (trials[k] || []).length, counted: k => lab.hits(k) === HIT[k] && (lab.p.walk !== k || wt >= TW),
    /** 直接跳到後面的步驟時，補上前面已經數過的結果 */
    fill(ks) { ks.forEach(k => { if (k !== lab.p.walk && !lab.counted(k)) { trials[k] = Array.from({ length: HIT[k] }, (_, i) => (i + .5) * P / (1 - WK[k][0])); } }); },
    who: () => x + (WK[lab.p.walk][1] + WK[lab.p.walk][0] * Math.min(wt, TW) / P) * L0,
    pitch: () => pitch, passed: () => x > W0 * .75,
    /** 畫面一開始就有已經發出的波：往回推算前幾圈的位置 */
    seed() { const u = lab.p.mode === 'pass' ? .4 : lab.p.mode === 'walk' ? 0 : lab.p.u; rings = []; for (let j = 7; j > 0; j--) rings.push({ x: x - u * c * P * j, t: t - P * j }); next = 0; },
    reset() { if (lab.p.mode === 'walk') { trials = {}; return lab.trial(); } t = 0; x = lab.p.mode === 'pass' ? W0 * .14 : lab.p.u > 0 ? W0 * .42 : lab.p.u < 0 ? W0 * .58 : W0 / 2; if (lab.p.z == null) lab.p.z = 0; lab.seed(); },
    onParam(k) { if (k.includes('sound')) lab.p.sound ? lab.play() : lab.stop(); if (k.includes('u') || k.includes('mode')) lab.reset(); else if (k.includes('walk') && lab.p.mode === 'walk') lab.trial(); },
    play() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); osc = ac.createOscillator(); vol = ac.createGain(); vol.gain.value = 0; osc.type = 'triangle'; osc.frequency.value = 520; osc.connect(vol).connect(ac.destination); osc.start(); vol.gain.setTargetAtTime(.07, ac.currentTime, .05); } catch (e) { lab.p.sound = false; } },
    stop() { try { if (osc) { const o = osc; vol.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => o.stop(), 160); } } catch (e) {} osc = null; lab.p.sound = false; },
    update(dt) {
      t += dt; if (lab.p.mode === 'star') return; const wk = lab.p.mode === 'walk', u = lab.p.mode === 'pass' ? .4 : wk ? 0 : lab.p.u;
      if (wk) { const w1 = Math.min(TW, wt + dt), v = 1 - WK[lab.p.walk][0], T = trials[lab.p.walk]; while (T.length < HIT[lab.p.walk] && (T.length + .5) * P / v <= w1 + 1e-6) T.push((T.length + .5) * P / v); wt = w1; }
      x += u * c * dt; next -= dt;
      if (next <= 0) { next += P; rings.push({ x, t }); } rings = rings.filter(r => (t - r.t) * c < W0 * 1.1);
      const lo = lab.p.mode === 'pass' ? -W0 * .05 : W0 * (u > 0 ? .42 : .26), hi = lab.p.mode === 'pass' ? W0 * 1.1 : W0 * (u > 0 ? .74 : .58); if (u > 0 && x > hi || u < 0 && x < lo) { if (lab.p.mode === 'pass') lab.seen.pass = true; x = u > 0 ? lo : hi; lab.seed(); }
      if (lab.p.mode === 'pass') { const dx = W0 / 2 - x, d = Math.hypot(dx, 90); pitch = 1 / (1 - u * dx / d); } else pitch = wk ? 1 - (wt < TW ? WK[lab.p.walk][0] : 0) : lab.heard();
      if (osc) osc.frequency.setTargetAtTime(520 * pitch, ac.currentTime, .04);
    },
    star(g, W, H) {
      const z = lab.p.z || 0, X = nm => W * .1 + (nm - 380) / 340 * W * .8; g.fillStyle = '#171B3A'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, (i * 104729) % 991 / 991 * H, 1.2, 'rgba(255,255,255,.5)');
      const gx = W * .5 + z * 900, gy = H * .3, sz = 1 - z * 2; g.save(); g.translate(gx, gy); g.rotate(-.4); for (let k = 0; k < 2; k++) for (let i = 0; i < 70; i++) { const a = i / 11 + k * Math.PI + t * .15, r = (6 + i * .9) * sz; pen.dot(g, r * Math.cos(a) * 1.3, r * Math.sin(a) * .55, 2.6 - i * .02, i % 3 ? '#C5BDFF' : '#FFD68A'); } pen.dot(g, 0, 0, 12 * sz, '#FFF0C2'); g.restore();
      if (Math.abs(z) > .01) { const d = z > 0 ? 1 : -1; pen.text(g, z > 0 ? '離我們越來越遠' : '朝我們靠近', gx, gy + 78, { align: 'center', size: 15, w: 700, color: '#fff', halo: false }); }
      const bar = (y, sh, name) => { const G = g.createLinearGradient(X(380), 0, X(720), 0);[[0, '#6B2BD9'], [.2, '#3355FF'], [.36, '#1FC3D6'], [.47, '#2FBF4B'], [.62, '#F2E22B'], [.76, '#FF8A1F'], [.9, '#E5261F'], [1, '#8E1010']].forEach(q => G.addColorStop(q[0], q[1])); g.fillStyle = G; g.beginPath(); g.roundRect(X(380), y, X(720) - X(380), 38, 8); g.fill(); LINES.forEach(l => { const q = X(l * (1 + sh)); if (q < X(716)) pen.line(g, q, y + 2, q, y + 36, '#0C0E1F', 4); }); pen.text(g, name, X(380), y - 14, { size: 14, w: 700, color: '#fff', halo: false }); };
      bar(H * .57, 0, '實驗室裡的光譜（不動）'); bar(H * .78, z, '從星系收到的光譜'); pen.text(g, '← 波長短', X(380), H * .78 + 56, { size: 13, color: '#C5CCE8', halo: false }); pen.text(g, '波長長 →', X(720), H * .78 + 56, { align: 'right', size: 13, color: '#C5CCE8', halo: false });
      if (Math.abs(z) > .01) LINES.forEach(l => { const q = X(l * (1 + z)); if (q < X(716)) pen.line(g, X(l), H * .57 + 42, q, H * .78 - 4, 'rgba(255,255,255,.45)', 1.6, [4, 5]); });
    },
    ambu(g, X, Y, k, flip) { g.save(); g.translate(X, Y); g.scale(flip ? -k : k, k); g.fillStyle = '#fff'; g.strokeStyle = '#7E88A8'; g.lineWidth = 2; g.beginPath(); g.roundRect(-34, -36, 62, 28, 6); g.fill(); g.stroke(); g.fillStyle = '#BBD6FF'; g.beginPath(); g.roundRect(12, -31, 13, 12, 3); g.fill(); g.fillStyle = '#E5412F'; g.fillRect(-20, -29, 5, 15); g.fillRect(-25, -24, 15, 5); g.fillStyle = Math.sin(t * 14) > 0 ? '#FF5A3D' : '#395FE9'; g.beginPath(); g.roundRect(-8, -43, 14, 7, 3); g.fill(); [-20, 16].forEach(d => { pen.dot(g, d, -6, 7, C.ink); pen.dot(g, d, -6, 2.6, '#fff'); }); g.restore(); },
    /** 車子停著，人在動：上面看圈圈碰到人，下面把每一次碰到記成一條線，三種動法排在一起比 */
    walk(g, W, H) {
      const s = W < 520, y1 = H * (s ? .56 : .62), cy = 62 + (y1 - 62) * .55, k = lab.p.walk, bx = lab.who(), v = WK[k][0], T = trials[k] || [], hit = T.length && wt < TW && wt - T[T.length - 1] < .13;
      g.save(); g.beginPath(); g.rect(0, 0, W, y1); g.clip(); rings.forEach(r => { const R = (t - r.t) * c; g.beginPath(); g.arc(r.x, cy, R, 0, 7); g.strokeStyle = `rgba(85,71,220,${clamp(.75 - R / W * .75, .08, .75)})`; g.lineWidth = 3; g.stroke(); }); g.restore();
      lab.ambu(g, x, cy + 18, s ? .8 : 1.1, false); pen.text(g, '停著', x, cy + 34, { align: 'center', size: 13, w: 700, color: C.muted });
      if (hit) pen.dot(g, bx, cy, s ? 34 : 42, 'rgba(255,200,61,.55)'); WL.drawBird(g, hit ? 'wow' : 'happy', bx, cy + 30, s ? 56 : 70);
      if (v && wt < TW) pen.arrow(g, bx + Math.sign(v) * 34, cy + 40, bx + Math.sign(v) * 78, cy + 40, '#B23F12', 6);
      g.fillStyle = 'rgba(255,255,255,.88)'; g.fillRect(0, y1, W, H - y1); pen.line(g, 0, y1, W, y1, '#D5DBEE', 2);
      pen.text(g, '同樣的時間，碰到幾個波？', 16, y1 + 18, { size: s ? 13 : 15, w: 700, color: C.muted });
      const X0 = s ? 84 : 116, X1 = W - (s ? 58 : 76), h = (H - y1 - 32) / 3; ['no', 'to', 'away'].forEach((q, i) => { const Q = trials[q]; if (!Q) return; const y = y1 + 32 + h * (i + .5), on = q === k, col = on ? C.orange : C.brand; pen.text(g, WK[q][2], X0 - 10, y, { align: 'right', size: s ? 13 : 15, w: 700, color: on ? '#B23F12' : C.ink }); pen.line(g, X0, y, X1, y, '#C9D2EE', 3); if (on && wt < TW) pen.dot(g, X0 + wt / TW * (X1 - X0), y, 4, '#8993B0'); Q.forEach(a => pen.line(g, X0 + a / TW * (X1 - X0), y - h * .3, X0 + a / TW * (X1 - X0), y + h * .3, col, 5)); pen.text(g, Q.length + ' 個', X1 + 10, y, { size: s ? 15 : 19, w: 800, color: on ? '#B23F12' : C.ink }); });
    },
    draw(g, W, H) {
      if (Math.abs(W - W0) > 1) { W0 = W; lab.reset(); }
      if (lab.p.mode === 'star') return lab.star(g, W, H); if (lab.p.mode === 'walk') return lab.walk(g, W, H);
      const pass = lab.p.mode === 'pass', s = W < 520, cy = pass ? H * .42 : H * .5, u = pass ? .4 : lab.p.u;
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); rings.forEach(r => { const R = (t - r.t) * c; g.beginPath(); g.arc(r.x, cy, R, 0, 7); g.strokeStyle = `rgba(85,71,220,${clamp(.75 - R / W * .75, .08, .75)})`; g.lineWidth = 3; g.stroke(); }); g.restore();
      if (pass) { g.fillStyle = '#D5DBEE'; g.fillRect(0, cy + 20, W, 8); }
      // 救護車
      lab.ambu(g, x, cy + 18, s ? .8 : 1.1, u < 0);
      if (pass) { WL.drawBird(g, pitch > 1.15 ? 'wow' : 'happy', W / 2, H * .8 - 10, s ? 78 : 104); if (lab.on('tone')) { const y = H * .9, q = clamp((pitch - .6) / 1.1, 0, 1), bw = Math.min(300, W * .6); g.beginPath(); g.roundRect(W / 2 - bw / 2, y, bw, 12, 6); g.fillStyle = '#fff'; g.fill(); const q0 = W / 2 - bw / 2 + (1 - .6) / 1.1 * bw; pen.line(g, q0, y - 7, q0, y + 19, C.ink, 3); pen.text(g, '原本的音調', q0, y - 18, { align: 'center', size: 13, w: 700 }); pen.dot(g, W / 2 - bw / 2 + q * bw, y + 6, 11, C.orange, '#fff'); pen.text(g, '低音', W / 2 - bw / 2 - 10, y + 6, { align: 'right', size: 13, w: 700, color: C.muted }); pen.text(g, '高音', W / 2 + bw / 2 + 10, y + 6, { size: 13, w: 700, color: C.muted }); } return; }
      const ex = s ? 30 : 46; [['L', ex], ['R', W - ex]].forEach(([q, X]) => { const on = lab.p.ear === q && lab.on('ear'); WL.drawBird(g, on ? 'joy' : 'happy', X, cy + 36, on ? (s ? 66 : 86) : (s ? 48 : 60)); });
      // 前後的波長
      const L = c * P, dim = (dir, col, key) => { if (!lab.on(key)) return; const rs = rings.map(r => r.x + dir * (t - r.t) * c).filter(q => dir > 0 ? q > x + 50 && q < W - ex - 24 : q < x - 50 && q > ex + 24).sort((a, b) => dir * (a - b)); if (rs.length < 2) return; const y = cy + H * .26, [a, b] = rs; [a, b].forEach(q => pen.line(g, q, cy, q, y, 'rgba(100,110,134,.35)', 1.5, [3, 4])); pen.dim(g, Math.min(a, b), y, Math.max(a, b), y, dir > 0 ? '右邊的波長' : '左邊的波長', col, { side: 16 }); if (lab.see && lab.on('was')) { const e = a + dir * L; pen.dim(g, Math.min(a, e), y + 44, Math.max(a, e), y + 44, '車子不動時', '#5B6685', { side: 16 }); } };
      dim(1, '#B23F12', 'dimR'); dim(-1, C.blue, 'dimL');
    },
    readouts: () => { const f = v => (v === 1 ? '和原本一樣' : v.toFixed(1) + ' 倍'), h = lab.heard(); return lab.p.mode !== 'wave' ? [] : [['左邊的波長', f(+lab.lamB().toFixed(2)), C.blue, 'LL'], ['右邊的波長', f(+lab.lamF().toFixed(2)), '#C2491A', 'LR'], ['你聽到的音調', Math.abs(h - 1) < .01 ? '和原本一樣' : h > 1 ? '變高' : '變低', C.brand, 'ton']]; },
    describe: () => lab.p.mode === 'star' ? '星系光譜。' : `波源${Math.abs(lab.p.u) < .05 ? '不動' : lab.p.u > 0 ? '向右移動' : '向左移動'}，你聽到的音調${lab.heard() > 1.01 ? '變高' : lab.heard() < .99 ? '變低' : '沒有改變'}。`,
  };
  return lab;
};
;
/* js/labs/energy.js */
/*
 * 第 7 關：能量守恆。lift：把箱子抬高（作功）；skate：水宮鳥從坡上滑下來。
 * 模型：軌道 y = 5(x/8)²，g = 10 m/s²。沿軌道的切線方向積分；動摩擦作功全部變成熱。
 */
WL.labs.energy = () => {
  const { C, pen, clamp } = WL, G = 10, A = 8, HM = 5; let x = -A, v = 0, heat = 0, t = 0, mx = 0, geo;
  const Y = q => HM * (q / A) ** 2;
  const lab = {
    note: '重力加速度取 10 m/s²。摩擦關掉時，軌道完全光滑，也不計空氣阻力。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { mode: 'skate', h: 4, m: 2, fric: false, stop: 'run', d: 0, walk: false }, seen: {},
    controls: [
      { key: 'h', type: 'range', label: '出發的高度 h', min: .5, max: 5, step: .1, unit: 'm', color: C.blue },
      { key: 'm', type: 'range', label: '水宮鳥和滑板的質量 m', min: 1, max: 4, step: 1, unit: 'kg', color: C.brand },
      { key: 'fric', type: 'toggle', label: '軌道有摩擦' },
      { key: 'stop', type: 'seg', label: '讓水宮鳥停在', options: [['top', '起點'], ['mid', '一半高'], ['low', '最低點'], ['run', '一直滑']] },
      { key: 'd', type: 'range', label: '抬高多少', min: 0, max: 3, step: .5, unit: 'm', color: C.blue, teach: true },
      { key: 'go', type: 'button', label: '從頭再滑一次', act: l => { l.reset(); } },
    ],
    E0: () => lab.p.m * G * lab.p.h, Ep: () => lab.p.m * G * Y(x), heat: () => heat, Ek: () => Math.max(0, lab.E0() - lab.Ep() - heat), speed: () => Math.sqrt(2 * lab.Ek() / lab.p.m), y: () => Y(x), best: () => mx,
    reset() { const q = { top: 1, mid: .5, low: 0, run: 1 }[lab.p.stop]; x = -A * Math.sqrt(lab.p.h * q / HM); v = 0; heat = 0; mx = 0; }, onParam() { lab.reset(); },
    update(dt) {
      t += dt; if (lab.p.mode !== 'skate' || lab.p.stop !== 'run') return; const n = 24, h = dt / n;
      for (let i = 0; i < n; i++) {
        const k = 2 * HM * x / A / A, L = Math.sqrt(1 + k * k), mu = lab.p.fric ? .055 : 0, f = mu * G / L; let a = -G * k / L; if (Math.abs(v) > 1e-4) a -= Math.sign(v) * f; else if (Math.abs(a) <= f) { v = 0; return; } else a -= Math.sign(a) * f;
        const w = v + a * h; if (lab.p.fric && v && w * v < 0) { v = 0; continue; } v = w; const ds = v * h; x += ds / L; heat = Math.min(lab.E0(), heat + lab.p.m * f * Math.abs(ds)); if (x > 0) mx = Math.max(mx, Y(x));
      }
      if (!lab.p.fric) { const e = Math.sqrt(Math.max(0, 2 * (G * lab.p.h - G * Y(x)))); if (e > .3) v = Math.sign(v) * e; }        // 無摩擦時修正數值誤差
    },
    bars(g, X, W, y0, y1, max, items) { const bw = W / items.length; pen.line(g, X, y1, X + W, y1, '#8993B0', 2); items.forEach((q, i) => { const h = q[1] / max * (y1 - y0), bx = X + i * bw + bw * .16; g.fillStyle = q[2]; g.beginPath(); g.roundRect(bx, y1 - Math.max(2, h), bw * .68, Math.max(2, h), [6, 6, 0, 0]); g.fill(); pen.text(g, q[1].toFixed(0) + ' J', bx + bw * .34, y1 - Math.max(2, h) - 12, { align: 'center', size: 14, w: 700 }); pen.text(g, q[0], bx + bw * .34, y1 + 15, { align: 'center', size: 13, w: 700, color: C.muted }); }); },
    lift(g, W, H) {
      const s = W < 520, gy = H * .84, u = H * (s ? .14 : .19), wk = lab.p.walk ? Math.min(1, t % 4.5 / 3) * Math.min(3 * u, W * .4) : 0, c0 = W * .34, cx = c0 + wk, { m, d } = lab.p, by = gy - d * u, bs = s ? 46 : 70; pen.line(g, 20, gy, W - 20, gy, '#8993B0', 3);
      for (let q = 0; q <= 3; q++) { pen.line(g, c0 - bs - 34, gy - q * u, c0 - bs - 24, gy - q * u, '#8993B0', 2); pen.text(g, q + ' m', c0 - bs - 40, gy - q * u, { align: 'right', size: 13, color: C.muted }); }
      const Gd = g.createLinearGradient(0, by - bs, 0, by); Gd.addColorStop(0, '#FFC79C'); Gd.addColorStop(1, '#F07F45'); g.fillStyle = Gd; g.strokeStyle = '#A84A1C'; g.lineWidth = 2; g.beginPath(); g.roundRect(cx - bs / 2, by - bs, bs, bs, 8); g.fill(); g.stroke(); pen.text(g, m + ' kg', cx, by - bs / 2, { align: 'center', size: 17, w: 800, color: '#5E2508', halo: false });
      pen.arrow(g, cx, by - bs - 4, cx, by - bs - 14 - m * 12, '#B23F12', 6); if (lab.on('Fl')) pen.text(g, `往上的力 ${m * G} N`, cx + 16, by - bs - 18, { size: 14, w: 700, color: '#B23F12' }); if (lab.p.walk && wk > bs) { g.globalAlpha = .35; g.setLineDash([5, 5]); g.strokeStyle = '#A84A1C'; g.strokeRect(c0 - bs / 2, by - bs, bs, bs); g.setLineDash([]); g.globalAlpha = 1; pen.text(g, '原本在這裡', c0, by - bs - 14, { align: 'center', size: 13, w: 700, color: C.muted }); } if (lab.p.walk) { pen.arrow(g, c0, gy + 24, c0 + Math.max(16, wk), gy + 24, C.blue, 5); pen.text(g, `水平走了 ${(wk / Math.min(3 * u, W * .4) * 3).toFixed(0)} m`, c0, gy + 46, { size: 14, w: 700, color: C.blue }); } else if (d) { pen.line(g, cx - bs / 2, gy, cx + bs / 2, gy, '#D9A27F', 2, [4, 5]); pen.dim(g, cx + bs / 2 + 18, gy, cx + bs / 2 + 18, by, `抬高 ${d} m`, C.blue); }
      if (lab.on('Wb')) lab.bars(g, W * .68, W * .2, H * .26, gy, 120, [['給了多少能量', m * G * d, C.orange]]); WL.drawBird(g, d ? 'joy' : 'happy', lab.p.walk ? cx : W * (s ? .58 : .56), gy, s ? 58 : 76);
    },
    draw(g, W, H) {
      if (lab.p.mode === 'lift') return lab.lift(g, W, H);
      const s = W < 520, br = lab.on('bars'), tw = br && !s ? W * .68 : W - 20, cx = 10 + tw / 2, u = Math.min((tw - 40) / 16.6, H * .1), gy = br && s ? H * .56 : H * .84, uy = Math.min(H * (br && s ? .075 : .125), u * 1.35), P = q => [cx + q * u, gy - Y(q) * uy]; geo = { cx, u, gy, uy };
      g.beginPath(); for (let q = -A; q <= A; q += .2) { const p = P(q); q > -A ? g.lineTo(...p) : g.moveTo(...p); } const e = P(A), b = P(-A); g.lineTo(P(A)[0], gy + 18); g.lineTo(b[0], gy + 18); g.closePath(); g.fillStyle = 'rgba(85,71,220,.10)'; g.fill();
      g.beginPath(); for (let q = -A; q <= A + .01; q += .2) { const p = P(q); q > -A ? g.lineTo(...p) : g.moveTo(...p); } g.strokeStyle = lab.p.fric ? '#A08B6C' : C.brand; g.lineWidth = 7; g.stroke();
      if (lab.on('lv')) { const yy = gy - lab.p.h * uy; pen.line(g, P(-A)[0], yy, P(A)[0], yy, C.blue, 2, [6, 7]); pen.text(g, `出發高度 ${lab.p.h.toFixed(1)} m`, cx, yy - 13, { align: 'center', size: 13, w: 700, color: C.blue }); }
      const [X, Yp] = P(x), k = 2 * HM * x / A / A * uy / u, a = -Math.atan(k); g.save(); g.translate(X, Yp - 3); g.rotate(a); WL.drawBird(g, lab.speed() > 7 ? 'wow' : lab.speed() > 1 ? 'joy' : 'happy', 0, -13, s ? 46 : 62); g.fillStyle = C.ink; g.beginPath(); g.roundRect(-23, -15, 46, 6, 3); g.fill(); pen.dot(g, -14, -6, 5, C.orange); pen.dot(g, 14, -6, 5, C.orange); g.restore();
      if (br) { const it = [['位能', lab.Ep(), C.blue], ['動能', lab.Ek(), C.orange]]; if (lab.p.fric && lab.on('ht')) it.push(['熱', heat, '#C43D3D']); const M = Math.max(60, lab.E0() * 1.05); s ? lab.bars(g, W * .14, W * .72, H * .72, H * .92, M, it) : lab.bars(g, W * .72, W * .25, H * .25, gy, M, it); if (lab.on('sum')) { const yS = s ? H * .92 - lab.E0() / M * H * .2 : gy - lab.E0() / M * (gy - H * .25); pen.line(g, s ? W * .14 : W * .72, yS, s ? W * .86 : W * .97, yS, C.ink, 2, [6, 6]); pen.text(g, `總共 ${lab.E0().toFixed(0)} J`, s ? W * .86 : W * .97, yS - 30, { align: 'right', size: 13, w: 700 }); } }
    },
    readouts: () => lab.p.mode === 'lift' ? [] : [['現在高度', lab.y().toFixed(1) + ' m', C.blue, 'yR'], ['現在速率', lab.speed().toFixed(1) + ' m/s', '#C2491A', 'vR'], ['位能＋動能', (lab.Ep() + lab.Ek()).toFixed(0) + ' J', C.brand, 'eR']],
    describe: () => `質量 ${lab.p.m} 公斤，從 ${lab.p.h} 公尺高滑下，現在高度 ${lab.y().toFixed(1)} 公尺、速率 ${lab.speed().toFixed(1)} 公尺每秒。`,
  };
  return lab;
};
;
/* js/labs/photo.js */
/*
 * 第 8 關：光電效應。
 * 模型：一顆光子最多交給一個電子；E > W 時射出電子，最大動能 = E − W。為了看清楚，假設每顆能量足夠的光子都打出一個電子。
 * 光子到達是隨機的（間隔取指數分布，平均每秒 I 顆），落點、電子的方向也隨機；電子的動能介於 0 和最大動能之間。
 */
WL.labs.photo = () => {
  const { C, pen, clamp } = WL, MET = { a: ['金屬甲', 2], b: ['金屬乙', 3], c: ['金屬丙', 4] }; let t = 0, ph = [], el = [], fl = [], next = 0, out = 0, hits = 0;
  const lab = {
    note: '三種金屬是示意用的，用來比較「脫離需要的能量」不同時的結果。假設每顆能量足夠的光子都打出一個電子。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { E: 1.8, I: 3, W: 'a' }, seen: {},
    controls: [
      { key: 'E', type: 'range', label: '光的顏色', min: 1.8, max: 6, step: .1, color: C.brand, fmt: v => lab.color(v) + (lab.on('ph') ? ` ${v.toFixed(1)} eV` : '') },
      { key: 'I', type: 'range', label: '光的強度', min: 1, max: 10, step: 1, fmt: v => v + (lab.on('ph') ? ' 顆/秒' : ''), color: C.orange },
      { key: 'W', type: 'seg', label: '金屬板', options: [['a', '金屬甲'], ['b', '金屬乙'], ['c', '金屬丙']] },
    ],
    color: E => E > 3.1 ? '紫外光' : E > 2.75 ? '紫光' : E > 2.5 ? '藍光' : E > 2.17 ? '綠光' : E > 2.1 ? '黃光' : E > 2 ? '橘光' : '紅光',
    rgb: E => E > 3.1 ? '#8A3FFC' : E > 2.75 ? '#6E3BE8' : E > 2.5 ? '#2F62F0' : E > 2.17 ? '#23A455' : E > 2.1 ? '#E0B400' : E > 2 ? '#FF8A1F' : '#E5352B',
    Wv: () => MET[lab.p.W][1], Ek: () => Math.max(0, +(lab.p.E - lab.Wv()).toFixed(2)), can: () => lab.p.E > lab.Wv() + 1e-9, out: () => out, hits: () => hits,
    reset() { ph = []; el = []; fl = []; next = 0; out = 0; hits = 0; }, onParam() { out = 0; hits = 0; },
    update(dt) {
      t += dt; next -= dt; while (next <= 0) { next += Math.min(2.5, -Math.log(1 - Math.random())) / .918 / lab.p.I; ph.push({ k: 0, d: Math.random() * 2 - 1, E: lab.p.E }); }   // 間隔最長限制 2.5 倍，除以 .918 讓平均維持 1/I
      ph.forEach(q => { q.k += dt / 1.1; if (q.k >= 1 && !q.x) { q.x = 1; hits++; if (lab.can()) { out++; const u = Math.random(), sn = (Math.random() * 2 - 1) * .8; el.push({ d: q.d, k: 0, v: .35 + Math.sqrt(lab.Ek() * (1 - .8 * u * u)) * .5, sn, cs: Math.sqrt(1 - sn * sn) }); } else fl.push({ d: q.d, k: 0 }); } });
      ph = ph.filter(q => !q.x); el.forEach(q => { q.k += dt * q.v; }); el = el.filter(q => q.k * q.cs < 1.6); fl.forEach(q => { q.k += dt * 2.6; }); fl = fl.filter(q => q.k < 1);
    },
    draw(g, W, H) {
      const s = W < 520, py = H * (s && lab.on('bill') ? .57 : .74), px = W * .1, pw = W * (s ? .8 : .52), mid = px + pw * .5, lx = W * (s ? .2 : .12), ly = s && H < 380 ? 90 : 104, col = lab.rgb(lab.p.E);
      // 金屬板
      const G = g.createLinearGradient(0, py, 0, py + 34); G.addColorStop(0, '#E8ECF6'); G.addColorStop(.5, '#A9B3CD'); G.addColorStop(1, '#7C87A8'); g.fillStyle = G; g.beginPath(); g.roundRect(px, py, pw, 34, 7); g.fill(); for (let i = 0; i < 12; i++) pen.dot(g, px + pw * (i + .5) / 12, py + 12 + (i % 2) * 9, 4, '#395FE9', '#DCE6FF');
      pen.text(g, `${MET[lab.p.W][0]}${lab.on('Wt') ? `　電子要 ${lab.Wv()} eV 才能離開` : ''}`, px, py + 52, { size: 14, w: 700 });
      // 燈
      const T = d => [mid + d * pw * .34, py]; g.beginPath(); g.moveTo(lx, ly); g.lineTo(...T(-1.15)); g.lineTo(...T(1.15)); g.closePath(); g.globalAlpha = .05 + lab.p.I * .014; g.fillStyle = col; g.fill(); g.globalAlpha = 1;
      g.save(); g.translate(lx, ly); g.rotate(Math.atan2(py - ly, mid - lx)); g.fillStyle = C.ink; g.beginPath(); g.roundRect(-40, -17, 48, 34, 10); g.fill(); g.fillStyle = col; g.beginPath(); g.roundRect(4, -13, 9, 26, 4); g.fill(); g.restore();
      // 光子：小波包，能量越大波越密
      if (lab.on('ph')) ph.forEach(q => { const [X, Yp] = T(q.d), x = lx + (X - lx) * q.k, y = ly + (Yp - ly) * q.k, a = Math.atan2(Yp - ly, X - lx); g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); const L = 17, w = 1.1 + lab.p.E * .32; for (let i = -L; i <= L; i++) { const yy = 7 * Math.cos(i / L * Math.PI / 2) * Math.sin(i / L * Math.PI * w * 1.6); i > -L ? g.lineTo(i, yy) : g.moveTo(i, yy); } g.strokeStyle = col; g.lineWidth = 3.4; g.stroke(); g.restore(); });
      fl.forEach(q => { const [X, Yp] = T(q.d); g.beginPath(); g.arc(X, Yp, 6 + q.k * 12, Math.PI, 0); g.strokeStyle = `rgba(120,130,160,${1 - q.k})`; g.lineWidth = 3; g.stroke(); });
      el.forEach(q => { const [X, Yp] = T(q.d), x = X + q.sn * q.k * H * .55, y = Yp - q.cs * q.k * H * .55; pen.line(g, x - q.sn * 22 * q.v, y + q.cs * 22 * q.v, x, y, 'rgba(57,95,233,.3)', 4); pen.dot(g, x, y, 8.5, C.blue, '#fff'); pen.text(g, '−', x, y + .5, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); });
      if (!lab.can() && lab.on('none') && hits > 2) pen.pill(g, '沒有電子跑出來', mid, H * .4, C.ink, '#fff', 15);
      // 能量去哪了：光子給的 ＝ 離開金屬用掉的 ＋ 剩下的動能
      if (lab.on('bill')) { const X = s ? W * .1 : W * .67, w = s ? W * .8 : W * .29, y = s ? H - 32 : H * .28, u = w / 6.2, E = lab.p.E, h = s ? 18 : 30; if (s) { const w0 = lab.Wv(), h2 = 26, ok = lab.can(); pen.text(g, `一顆光子給 ${E.toFixed(1)} eV，去哪了？`, X, y - 15, { size: 13, w: 700 }); g.fillStyle = '#A9B3CD'; g.beginPath(); g.roundRect(X, y, Math.min(w0, E) * u, h2, 6); g.fill(); pen.text(g, ok ? `離開金屬 ${w0}` : '不夠用', X + Math.min(w0, E) * u / 2, y + h2 / 2, { align: 'center', size: 13, w: 700, halo: false }); if (ok) { g.fillStyle = C.orange; g.beginPath(); g.roundRect(X + w0 * u, y, lab.Ek() * u, h2, 6); g.fill(); if (lab.Ek() > 1.4) pen.text(g, `動能 ${lab.Ek().toFixed(1)}`, X + (w0 + lab.Ek() / 2) * u, y + h2 / 2, { align: 'center', size: 13, w: 700, halo: false }); } else { g.setLineDash([5, 5]); g.strokeStyle = '#C43D3D'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(X, y, w0 * u, h2, 6); g.stroke(); g.setLineDash([]); pen.text(g, `要 ${w0} 才能離開`, X + w0 * u + 8, y + h2 / 2, { size: 13, w: 700, color: '#C43D3D' }); } return; }
        const free = lab.on('line'), x0 = W * .665, bw = W * .315, top = free ? 74 : H * .13, yb = free ? H * .5 : H * .84, v = (yb - top - 62) / 6.2, w0 = lab.Wv(), ok = lab.can(), c1 = x0 + bw * .07, c2 = x0 + bw * .4, wb = bw * .22, tx = c2 + wb + 9;
        g.fillStyle = 'rgba(255,255,255,.93)'; g.beginPath(); g.roundRect(x0, top, bw, yb - top + 34, 18); g.fill(); g.lineWidth = 1.5; g.strokeStyle = C.line; g.stroke();
        pen.text(g, '光子的能量去哪了？（eV）', x0 + bw / 2, top + 22, { align: 'center', size: Math.min(15, bw / 13), w: 800, halo: false });
        const bar = (x, y0, e, fill, txt, tc) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y0 - e * v, wb, e * v, 7); g.fill(); if (e * v > 20) pen.text(g, txt, x + wb / 2, y0 - e * v / 2, { align: 'center', size: 17, w: 800, color: tc, halo: false }); };
        bar(c1, yb, E, col, E.toFixed(1), '#fff'); pen.text(g, '光子給的', c1 + wb / 2, yb + 17, { align: 'center', size: 13, w: 700, halo: false });
        pen.line(g, c1 + wb, yb - w0 * v, tx + bw * .26, yb - w0 * v, '#8A93AD', 2, [5, 5]);
        if (ok) { bar(c2, yb, w0, '#A9B3CD', String(w0), C.ink); bar(c2, yb - w0 * v, lab.Ek(), C.orange, lab.Ek().toFixed(1), C.ink); pen.text(g, '離開金屬', tx, yb - w0 * v / 2 - 9, { size: 13, w: 700, color: '#4C5674', halo: false }); pen.text(g, '用掉的 W', tx, yb - w0 * v / 2 + 9, { size: 13, w: 700, color: '#4C5674', halo: false }); if (lab.Ek() * v > 14) { const my = yb - (w0 + lab.Ek() / 2) * v; pen.text(g, '剩下的', tx, my - 9, { size: 13, w: 700, color: '#B23F12', halo: false }); pen.text(g, '變動能', tx, my + 9, { size: 13, w: 700, color: '#B23F12', halo: false }); } }
        else { bar(c2, yb, E, '#A9B3CD', '', C.ink); g.setLineDash([5, 5]); g.strokeStyle = '#C43D3D'; g.lineWidth = 2.5; g.beginPath(); g.roundRect(c2, yb - w0 * v, wb, w0 * v, 7); g.stroke(); g.setLineDash([]); pen.text(g, `要 ${w0} 才能`, tx, yb - w0 * v / 2 - 9, { size: 13, w: 700, color: '#C43D3D', halo: false }); pen.text(g, '離開金屬', tx, yb - w0 * v / 2 + 9, { size: 13, w: 700, color: '#C43D3D', halo: false }); }
        pen.text(g, '電子怎麼用', c2 + wb / 2, yb + 17, { align: 'center', size: 13, w: 700, halo: false });
      }
      if (lab.on('line') && !s) { const X = W * .68, Yb = H * .9, w = W * .27, hh = H * .26, w0 = lab.Wv(), fx = e => X + e / 6 * w, fy = k => Yb - k / 4 * hh; pen.line(g, X, Yb, X + w, Yb, '#5B6685', 2); pen.line(g, X, Yb, X, Yb - hh, '#5B6685', 2); pen.line(g, fx(w0), Yb, fx(6), fy(6 - w0), C.brand, 3.5); if (lab.can()) pen.dot(g, fx(lab.p.E), fy(lab.Ek()), 8, C.orange, '#fff'); pen.text(g, '電子最大動能', X, Yb - hh - 13, { size: 13, w: 700, color: '#B23F12' }); pen.text(g, '光子能量（頻率）→', X + w, Yb + 15, { align: 'right', size: 13, w: 700, color: C.muted }); }
    },
    readouts: () => [['一顆光子的能量', lab.p.E.toFixed(1) + ' eV', C.brand, 'ER'], ['平均每秒跑出的電子', (lab.can() ? lab.p.I : 0) + ' 個', C.blue, 'nR'], ['電子最大動能', lab.can() ? lab.Ek().toFixed(1) + ' eV' : '沒有電子', '#C2491A', 'kR']],
    describe: () => `${lab.color(lab.p.E)}，光子能量 ${lab.p.E.toFixed(1)} 電子伏特，照射${MET[lab.p.W][0]}，${lab.can() ? `電子最大動能 ${lab.Ek().toFixed(1)} 電子伏特` : '沒有電子射出'}。`,
  };
  return lab;
};
;
/* ../wave-lab/js/labs/rope.js */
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
/* ../wave-lab/js/labs/light.js */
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
/* ../wave-lab/js/labs/slit.js */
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
 * lessons.js：高一必修 24 關的外框，依課本六章排列（ch 是第幾章）。逐步教學在 teach/；欄位說明見 wave-lab/js/lessons.js。
 * 題目取自 gsat/data/questionBank.js（以題幹開頭比對）。有 vault 的八關會出現在最後的發射密碼任務。
 */
WL.lessons = [
  {
    id: 'scale', top: [8, 12, 15], ch: 1, lab: 'scale', chapter: '1-2 單位與數量級', title: '從原子核到銀河', question: '原子核和原子，大小差幾倍？', goal: '用 10 的次方比較大小，認識基本單位、前綴詞和導出單位。', origin: 'node-N02',
    predict: { story: '把一個原子放大到像 100 公尺寬的操場。', q: '這時候原子核有多大？', setup: {}, opts: ['像一輛車', '像一顆籃球', '像一粒小珠子'], truth: 2, reveal: '只有 1 毫米左右，原子核比原子小十萬倍。' },
    tries: ['從水宮鳥一路縮小到原子核', '一路放大到銀河系', '切到「數量級」，找出 3.16 這個分界', '切到「前綴詞」，看 k、M、G 各是幾倍', '切到「總整理」，考考自己記得幾個'],
    op: { text: '調整前面的數字，找出「剛好會進位成 10⁹」的最小值。', setup: { mode: 'order', a: 6 }, controls: ['a'], test: l => Math.abs(l.p.a - 3.2) < .01, hint: '分界是 √10，大約 3.16。這把滑桿每格是 0.1。', done: '3.2 剛好超過 3.16，數量級進位成 10⁹。' },
    bank: [{ stem: '原子直徑的數量級約為', back: 'ratio', hint: '你縮小到幾次方的時候看到原子？' }, { stem: '下列何者屬於 SI', back: 'base', hint: '基本單位只有七個，牛頓、庫侖都不在裡面。' }, { stem: '原子核的直徑約', back: 'ratio', hint: '原子核比原子小 10⁵ 倍，把 100 公尺也除以 10⁵。' }, { stem: '關於現行 SI 單位制', back: 'si', hint: '現在的定義都改用固定不變的常數。', bonus: true }],
  },
  {
    id: 'atom', top: [3, 7, 9], ch: 2, lab: 'atom', chapter: '2-1・2-2 原子的結構', title: '打進原子裡面', question: '看不見的原子，怎麼知道裡面有什麼？', goal: '從實驗證據推出電子和原子核。', origin: 'node-N06',
    predict: { story: '拿很小很快的粒子，去射一片很薄的金箔。', q: '粒子大部分會怎樣？', setup: {}, opts: ['被彈回來', '卡在金箔裡', '直接穿過去'], truth: 2, reveal: '大部分直接穿過去，因為原子裡面幾乎是空的。' },
    tries: ['比較兩種原子模型的結果', '換不同的金屬當陰極', '一層一層放大到夸克'],
    op: { text: '自己瞄準！讓 α 粒子幾乎沿原路彈回來（偏轉超過 150 度）。', setup: { mode: 'shot', model: 'core', aim: .6 }, controls: ['aim'], test: l => l.ang() > 150, prog: l => l.ang() == null ? '發射中' : '上一顆偏轉 ' + l.ang().toFixed(0) + ' 度', hint: '原子核在正中心。瞄得越準，推力越大。', done: '要正面對準原子核才會彈回來，差一點點就穿過去了，可見原子核很小。' },
    bank: [{ stem: '關於物質組成的層次', back: 'quark', hint: '照著「物質、原子、原子核、質子中子、夸克」的順序想。' }, { stem: '拉塞福金箔散射實驗中，大多數', back: 'empty', hint: '大多數穿過去、極少數彈回來，要同時解釋兩件事。' }, { stem: '比較陰極射線與拉塞福', back: 'core', hint: '一個實驗找到電子，另一個找到原子核，不要混在一起。', bonus: true }],
  },
  {
    id: 'forces', top: [2, 6, 8], ch: 2, lab: 'forces', chapter: '2-3 基本交互作用', title: '世界上的四種力', question: '原子核裡都是正電，怎麼不會炸開？', goal: '分清楚四種基本作用力各管什麼。', origin: 'node-N27',
    predict: { story: '你用手推桌子。', q: '桌子推你的力，骨子裡是哪一種力？', setup: {}, opts: ['重力', '電磁力', '一種特別的「推力」'], truth: 1, reveal: '是電磁力：手和桌子的電子互相排斥。' },
    tries: ['關掉強力，看原子核會怎樣', '把兩個質子慢慢拉近', '讓中子衰變'],
    op: { text: '調整距離，讓兩個質子不再互相推開，而是互相拉住。', setup: { mode: 'pair', r: 7 }, controls: ['r'], test: l => l.net() > 0, hint: '強力只有在很近的距離才會出現。', done: '靠近到約 2 × 10⁻¹⁵ 公尺以內，強力贏過靜電力。' },
    bank: [{ stem: '自然界四種基本交互作用中', back: 'order', hint: '能把質子硬黏在一起的，和兩顆質子之間小到可以不管的，各是哪一種？' }, { stem: '日常生活中的摩擦力', back: 'touch', hint: '想想手壓桌子時，是誰和誰在互相排斥。' }, { stem: '關於四大基本交互作用的特性', back: 'grav', hint: '先分長程、短程，再看各自管什麼。', bonus: true }],
  },
  {
    id: 'coulomb', top: [10, 11, 12], ch: 2, lab: 'coulomb', chapter: '2-3 靜電力', title: '電荷的推與拉', question: '兩個電荷離遠一倍，力會剩一半嗎？', goal: '看出靜電力和電量、距離的關係。', origin: 'node-N19',
    predict: { story: '兩顆帶電的球互相推來推去。現在把它們的距離拉開成 2 倍。', q: '推力會變成原來的多少？', setup: {}, opts: ['剩一半', '剩四分之一', '沒有變'], truth: 1, reveal: '距離變 2 倍，力只剩四分之一。' },
    tries: ['把乙球換成負電，看箭頭方向', '甲、乙電量差很多時，比較兩邊受的力', '距離從 1 格拉到 6 格，看力掉得多快'],
    op: { text: '兩球各帶 1 份電，現在相距 6 格。只能動距離，讓力變成原來的 4 倍。', setup: { q1: 1, q2: 1, r: 6 }, controls: ['r'], test: l => Math.abs(l.F() - 4) < .01, prog: l => `現在的力是原來的 ${l.F().toFixed(1)} 倍`, hint: '力和距離的平方成反比。要變 4 倍，距離要變成原來的幾分之一？', done: '6 格變 3 格，距離剩一半，力就變成 4 倍。' },
    bank: [{ stem: '關於兩點電荷間的庫侖靜電力', back: 'law', hint: '分兩部分檢查：和電量是「乘積」還是「和」？和距離是幾次方？' }, { stem: '帶電量 $+4Q$ 的甲球', back: 'pair', hint: '兩個力是同一件事的兩面，想想作用力和反作用力。' }, { stem: '比較「靜電力」與「萬有引力」', back: 'grav', hint: '電荷有正有負，質量有負的嗎？', bonus: true }],
    vault: { spot: '兩顆帶電球', text: '兩顆帶電球互相吸引。後來一顆的電量變 4 倍，另一顆變 2 倍，距離也變成 2 倍。', ask: '力變成原來的幾倍？', ans: 2, preset: { q1: 1, q2: -1, r: 2 }, back: '電量的部分是 4 × 2，距離的部分要除以 2 的平方。' },
  },
  {
    id: 'decay', top: [1, 3, 4], ch: 2, lab: 'decay', chapter: '2-3・5-4 放射性', title: '會自己變身的原子', question: '考古學家怎麼知道木頭有幾歲？', goal: '認識三種射線，並用半衰期算時間。', origin: 'node-N26',
    predict: { story: '有 64 個不穩定的原子核，過了一段時間剩 32 個。', q: '再過一樣長的時間，會剩幾個？', setup: {}, opts: ['0 個，全部衰變完', '16 個', '32 個，不會再變'], truth: 1, reveal: '每次都剩下「剩下的一半」，所以是 16 個。' },
    tries: ['用不同的東西擋三種射線', '按半衰期按到只剩 2 個', '從鈾開始，自己做一條衰變鏈'],
    op: { text: '從鈾-238 開始，讓它變成鏷-234（原子序 91）。', setup: { mode: 'chain' }, controls: ['alpha', 'beta'], test: l => l.Z() === 91 && l.A() === 234, prog: l => '現在：質量數 ' + l.A() + '、原子序 ' + l.Z(), hint: '質量數要少 4，只有一種衰變做得到。之後原子序再加 1。', done: '先 α（92 → 90），再 β（90 → 91）。做錯了可以按重設。' },
    bank: [{ stem: '關於 $\\alpha$、$\\beta$、$\\gamma$ 三種射線', back: 'pen', hint: '一個是原子核、一個是電子、一個是電磁波。' }, { stem: '關於放射性同位素的「半衰期」', back: 'half', hint: '加熱會改變半衰期嗎？兩個半衰期之後還剩多少？' }, { stem: '關於核反應方程式與衰變規則', back: 'beta', hint: '分別檢查質量數和原子序的變化。', bonus: true }],
  },
  {
    id: 'graph', top: [7, 10, 12], ch: 3, lab: 'graph', chapter: '3-1 物體運動的描述', title: '會說話的圖', question: '車子停下的那一瞬間，加速度也是零嗎？', goal: '從 v–t 圖讀出速度、加速度和位移。', origin: 'node-N03',
    predict: { story: '水宮鳥往前衝，每秒慢一點，停了一下，然後開始倒退。', q: '速度剛好是零的那一瞬間，加速度是？', setup: {}, opts: ['也是零，因為停住了', '不是零', '不一定，要看車子多重'], truth: 1, reveal: '速度是零，但加速度一直都在，所以車子才會接著倒退。' },
    tries: ['加速度設成 0，看圖線的樣子', '起始速度 8、加速度 −2，看車子怎麼跑', '拖曳圖上的時間，對照車子的位置'],
    op: { text: '起始速度固定 2 m/s。調整加速度，讓車子第 4 秒時離起點 24 m。', setup: { xm: 40, v0: 2, a: 0, t: 4, still: true }, controls: ['a'], test: l => Math.abs(l.x(4) - 24) < .05 && Math.abs(l.p.t - 4) < .05, prog: l => `第 4 秒離起點 ${l.x(4).toFixed(0)} m`, hint: '看圖線下方的面積：底是 4 秒，要讓梯形面積等於 24。', done: '加速度 2 m/s²。梯形面積（2 + 10）× 4 ÷ 2 = 24。' },
    bank: [{ stem: '在 $v-t$ 圖（縱軸速度', back: 'slope', hint: '斜率 = 縱軸的變化 ÷ 橫軸的變化。' }, { stem: '將球鉛直上拋', back: 'top', hint: '把它想成剛才那台會倒退的車。圖線穿過橫軸時，斜率有變嗎？' }],
    vault: { spot: '測速儀表', text: '一台車從靜止出發，每秒加速 2 m/s，共跑了 3 秒。', ask: '離起點幾公尺？', ans: 9, preset: { v0: 0, a: 1, t: 0, still: true }, back: '3 秒時速度是 6 m/s。圖線下方是三角形，面積 = 底 × 高 ÷ 2。' },
  },
  {
    id: 'force', top: [1, 7, 11], ch: 3, lab: 'force', chapter: '3-2 牛頓運動定律', title: '推車大挑戰', question: '推力和阻力一樣大，車子會停下來嗎？', goal: '用合力判斷物體會加速、減速還是維持原樣。', origin: 'node-N04',
    predict: { story: '車子正在往前跑。推它的力和擋它的力剛好一樣大。', q: '接下來車子會？', setup: {}, opts: ['慢慢停下來', '馬上停住', '用同樣的速率一直跑'], truth: 2, reveal: '合力是零，速率不變，車子一直用原來的速率前進。' },
    tries: ['不推也不擋，給它一個起始速度', '同樣的力，換不同質量的車', '打開摩擦，看車子多久停下來'],
    op: { text: '車子 4 kg，左邊有 6 N 的力擋著。調整向右的力，讓加速度剛好是 2 m/s²，方向向右。', setup: { m: 4, L: 6, R: 0, v0: 0, fric: false, mode: 'cart' }, controls: ['R'], test: l => l.p.m === 4 && l.p.L === 6 && l.net() === 8, hint: '先算需要多少合力：F = 4 × 2。再加上要抵消的 6 N。', done: '合力要 8 N，加上抵消的 6 N，所以要推 14 N。' },
    bank: [{ stem: '關於牛頓第一運動定律（慣性定律）', back: 'inertia', hint: '回想冰面上沒有人推的車子。' }, { stem: '公車緊急煞車時', back: 'inertia', hint: '先問：有沒有真的「誰」在推乘客？' }, { stem: '起重機以繩索吊起', back: 'bal', hint: '等速的時候，合力是多少？', bonus: true }],
    vault: { spot: '推進器', text: '2 kg 的物體在光滑平面上，同時受到向右 12 N 和向左 2 N 的力。', ask: '加速度是幾 m/s²？', ans: 5, preset: { R: 4, L: 0, m: 2, mode: 'cart' }, back: '方向相反要相減，先求合力，再除以質量。' },
  },
  {
    id: 'spring', top: [5, 7, 8], ch: 3, lab: 'spring', chapter: '3-2 彈力與摩擦力', title: '會調整的摩擦力', question: '推不動的箱子，摩擦力有多大？', goal: '用虎克定律算彈力，並分清靜摩擦和動摩擦。', origin: 'node-N05',
    predict: { story: '你用 5 N 拉一個重 50 N 的箱子，它沒有動。', q: '摩擦力是多少？', setup: {}, opts: ['0，因為沒有動', '5 N', '50 N'], truth: 1, reveal: '5 N，剛好抵消你的推力。' },
    tries: ['換硬的彈簧，掛一樣的重量', '慢慢加大拉力，看摩擦力', '疊上第二個箱子'],
    op: { text: '換成硬彈簧（200 N/m）了。讓它剛好伸長 3 公分。', setup: { mode: 'spring', k: 200, F: 0 }, controls: ['F'], test: l => l.p.k === 200 && l.p.F === 6, prog: l => '現在伸長 ' + l.cm().toFixed(1) + ' 公分', hint: 'F = kx，x 要用公尺：200 × 0.03。', done: '200 × 0.03 = 6 N。' },
    bank: [{ stem: '在彈性限度內，關於彈簧彈力', back: 'hooke', hint: '回想表格：重量 2 倍，伸長 2 倍。彈力的方向呢？' }, { stem: '重 $50$ N 的木箱靜置', back: 'static', hint: '還沒動的時候，合力是多少？' }, { stem: '水平地面上的木塊受「由零漸增」', back: 'kin', hint: '把過程分成「還沒動」和「滑動後」兩段來看。', bonus: true }],
  },
  {
    id: 'orbit', top: [1, 5, 10], ch: 3, lab: 'orbit', chapter: '3-3 天體運動', title: '繞著太陽跑', question: '行星靠近太陽時，會跑得比較快嗎？', goal: '用克卜勒三定律描述行星怎麼繞太陽。', origin: 'node-N07',
    predict: { story: '行星的軌道不是正圓，有時離太陽近，有時離太陽遠。', q: '離太陽比較近的時候，行星跑得？', setup: {}, opts: ['比較快', '比較慢', '一樣快'], truth: 0, reveal: '離太陽越近，跑得越快。' },
    tries: ['把軌道調到最扁，看行星的快慢', '關掉太陽的引力', '半徑 1 格和 4 格，比較繞一圈的時間'],
    op: { text: '調整軌道的形狀，讓行星在近日點的速率剛好是遠日點的 3 倍。', setup: { a: 2.5, e: 0, sect: false, grav: true }, controls: ['e'], test: l => Math.abs(l.ratio() - 3) < .05, hint: '軌道越扁，近日點越近、遠日點越遠，速率差越多。看著下面的倍數調。', done: '這時遠日點的距離剛好也是近日點的 3 倍：遠 3 倍，慢 3 倍。' },
    bank: [{ stem: '關於克卜勒第一定律', back: 'focus', hint: '太陽在橢圓的正中央嗎？' }, { stem: '依克卜勒第二定律', back: 'area', hint: '相同時間、相同面積：離得近時要怎麼跑才補得回來？' }, { stem: '太空人在繞地球軌道上', back: 'free', hint: '如果真的沒有引力，太空站會怎麼飛？' }, { stem: '兩人造衛星甲、乙', back: 'slow', hint: '軌道越大，繞一圈越久，跑得越慢。', bonus: true }],
    vault: { spot: '星圖', text: '有一顆行星繞太陽一圈要 8 年。地球離太陽的距離當作 1。', ask: '它離太陽的距離是多少？', ans: 4, preset: { a: 1, e: 0 }, back: 'T² = 8 × 8 = 64，什麼數的三次方是 64？' },
  },
  {
    id: 'induct', top: [3, 9, 12], ch: 4, lab: 'induct', chapter: '4-1・4-2 電與磁', title: '電和磁變魔術', question: '沒有電池，線圈怎麼會有電？', goal: '知道什麼時候會有感應電流，以及電流的方向。', origin: 'node-N21',
    predict: { story: '把一根很強的磁鐵放進線圈裡，然後放著不動。線圈沒有接電池。', q: '線圈裡會有電流嗎？', setup: {}, opts: ['會，磁鐵越強電流越大', '不會，磁鐵要動才會有', '不管怎樣都不會有'], truth: 1, reveal: '磁鐵不動就沒有電流；推進去或拉出來的時候才有。' },
    tries: ['慢慢推和快速推，比較指針', '換成 S 極再推一次', '用手拖著磁鐵來回動'],
    op: { text: '現在 S 極朝著線圈。想辦法讓指針往「右」偏。', setup: { mode: 'coil', pole: 'S', x: -2.9, spd: 'fast' }, controls: ['in', 'out', 'spd'], test: l => !!(l.act && l.act.done && l.act.sign > 0 && l.act.pole === 'S'), hint: 'N 極推進去時是往右偏。換成 S 極，方向會相反；推改成拉，方向也會相反。', done: 'S 極拉出來，兩次相反剛好轉回來，指針就往右了。' },
    bank: [{ stem: '根據法拉第電磁感應定律', back: 'cond', hint: '關鍵是「有磁場」還是「磁場有變化」？' }, { stem: '悠遊卡沒有電池', back: 'cond', hint: '卡片裡有線圈。讀卡機要提供什麼，線圈才會有電流？' }, { stem: '一長直導線通有向北的電流', back: 'rev', hint: '電流反過來時，剛才的磁針怎麼了？', bonus: true }],
    vault: { spot: '線圈和磁鐵', text: '① 磁鐵放在線圈裡不動　② 磁鐵推進線圈　③ 磁鐵從線圈拉出來　④ 磁鐵不動，線圈自己靠過去。', ask: '有幾種情況會產生感應電流？', ans: 3, preset: { mode: 'coil', pole: 'N', x: -2.9 }, back: '只要穿過線圈的磁場有「改變」就算，誰在動不重要。' },
  },
  {
    id: 'home', top: [3, 4, 6], ch: 4, lab: 'home', chapter: '4-2 家庭用電', title: '別再跳電了', question: '為什麼同時開吹風機和微波爐會跳電？', goal: '用總電流判斷用電安不安全。', origin: 'node-N22',
    predict: { story: '廚房同時開了好幾台大功率的電器，突然跳電。', q: '是因為什麼太大？', setup: {}, opts: ['電壓', '總電流', '某一台壞掉了'], truth: 1, reveal: '是總電流超過開關的上限，電壓一直都是 110 V。' },
    tries: ['比較串聯和並聯，關掉一顆燈泡', '一台一台打開，看總電流', '找出最多能同時開哪些電器'],
    op: { text: '同時開「三台」電器，而且不能跳電。', setup: { mode: 'house', a: false, b: false, c: false, d: false }, controls: ['a', 'b', 'c', 'd'], test: l => l.count() === 3 && !l.over(), prog: l => '開了 ' + l.count() + ' 台，' + l.I().toFixed(1) + ' A' + (l.over() ? '，跳電了' : ''), hint: '20 A × 110 V = 2200 W，總功率不能超過這個數字。', done: '總功率在 2200 W 以內就安全。' },
    bank: [{ stem: '家庭中各電器', back: 'par', hint: '關掉電視，冰箱會不會停？' }, { stem: '廚房同時開啟多個大功率電器', back: 'why', hint: '電壓有變嗎？主線上的電流呢？' }, { stem: '關於家庭用電與安全', back: 'cord', hint: '開關要裝在主線上，才量得到總電流。', bonus: true }],
  },
  {
    id: 'em', top: [4, 5, 6], ch: 4, lab: 'em', chapter: '4-3 電磁波', title: '看不見的光', question: '手機訊號和 X 光，竟然是同一種東西？', goal: '知道電磁波怎麼產生，以及頻率和波長的關係。', origin: 'node-N18',
    predict: { story: 'X 射線可以穿過身體，無線電波不行。', q: '在真空中，誰跑得比較快？', setup: {}, opts: ['X 射線', '無線電波', '一樣快'], truth: 2, reveal: '一樣快，都是光速，差別在頻率和波長。' },
    tries: ['讓電荷來回振動', '拉動頻率，看波長怎麼變', '改變開口的大小，看波怎麼散開'],
    op: { text: '找出波長大約是 10⁻² 公尺（1 公分）的電磁波。', setup: { mode: 'spec', f: 17, air: false }, controls: ['f'], test: l => Math.round(Math.log10(l.lam())) === -2, prog: l => '現在是' + l.band()[2], hint: '用 v = fλ：3 × 10⁸ ÷ 0.01 是多少？', done: '頻率約 3 × 10¹⁰ Hz，是微波。' },
    bank: [{ stem: '下列電磁波依「頻率由低到高」', back: 'spec', hint: '從左到右：無線電波在最左邊，γ 射線在最右邊。' }, { stem: '無線電波與 X 射線在「真空中」', back: 'speed', hint: '拉動頻率時，速率的數字有變嗎？' }, { stem: '關於電磁波的性質與應用', back: 'use', hint: '電磁波需要介質嗎？每個光子的能量和頻率有關。', bonus: true }],
  },
  {
    id: 'wave', top: [2, 5, 8], ch: 4, lab: 'rope', chapter: '4-4 波的基本性質', title: '繩子上的波', question: '波往右跑，繩子有跟著跑嗎？', goal: '認識波長、頻率、波速，會用 v = fλ。', origin: 'node-N14',
    predict: { story: '你抖一下繩子，一個波往右跑過去。', q: '繩子上的一小段會怎麼動？', setup: {}, opts: ['跟著波往右跑', '只在原地上下動', '完全不動'], truth: 1, reveal: '只在原地上下動，跑過去的是波形和能量。' },
    tries: ['點一下繩子，盯著橘色珠子', '改變頻率，看波長', '換成粗繩，看波速'],
    op: { text: '繩子不准換。把波長調成 0.80 公尺。', setup: { f: 1, F: 4, mu: 'thin', race: false }, controls: ['f'], test: l => Math.abs(l.lam() - .8) < .01, hint: '這條繩子的波速是 4 m/s。f = v ÷ λ。', done: '4 ÷ 0.8 = 5 Hz。' },
    bank: [{ stem: '波速 $v$、頻率 $f$ 與波長', back: 'v', hint: '每秒跑出 f 個波長。' }, { stem: '繩波沿水平繩子向右傳播時', back: 'bead', hint: '回想那顆橘色珠子。' }, { stem: '繩波由細繩傳入粗繩後', back: 'thick', hint: '頻率由誰決定？波速由誰決定？', bonus: true }],
  },
  {
    id: 'refract', top: [2, 4, 7], ch: 4, lab: 'light', chapter: '4-4 反射與折射', title: '轉彎的光', question: '筷子插進水裡，為什麼看起來斷了？', goal: '用快慢解釋光的折射。', origin: 'node-N16',
    predict: { story: '光從空氣斜斜地射進水裡，轉了一個彎。', q: '為什麼會轉彎？', setup: {}, opts: ['水把光推開', '光在水裡跑得比較慢', '光在水裡變了顏色'], truth: 1, reveal: '因為光在水裡跑得比較慢。' },
    tries: ['比較入射角和反射角', '改從水裡往上照，慢慢加大角度', '換成玻璃或鑽石'],
    op: { text: '光從空氣射進水裡。調整入射角，讓折射角大約是 40°。', setup: { a: 20, from: 'top', top: 'air', bot: 'water' }, controls: ['a'], test: l => { const c = l.calc(); return !c.tir && Math.abs(c.b - 40) < .5; }, hint: '進到水裡會偏向法線，所以入射角要比 40° 大。', done: '入射角大約 58.5°，比 40° 大，因為光在水裡變慢。' },
    bank: [{ stem: '光的反射定律內容', back: 'reflect', hint: '兩個角度一樣大。粗糙的表面也遵守嗎？' }, { stem: '光從空氣斜射進入水中時折射線', back: 'slow', hint: '回想走進沙灘的隊伍。' }, { stem: '波（含光波）跨越介質界面折射時', back: 'f', hint: '波速、波長、頻率，哪一個不變？', bonus: true }],
  },
  {
    id: 'fringe', top: [3, 7, 8], ch: 4, lab: 'slit', chapter: '4-4 光的干涉', title: '光加光變暗', question: '兩道光疊在一起，怎麼反而變暗？', goal: '用波的疊加解釋亮紋和暗紋。', origin: 'node-N17',
    predict: { story: '屏幕上已經有一道光，再加一道一樣的光。', q: '屏幕上每個地方都會變亮嗎？', setup: {}, opts: ['會，每個地方都變亮', '不會，有些地方反而變暗'], truth: 1, reveal: '有些地方變成全暗，因為兩個波互相抵消。' },
    tries: ['遮住、打開下面的縫', '拖動 P 點，看兩個波的步調', '換不同顏色的光'],
    op: { text: '把 P 點移到第 2 亮紋（多走剛好 2 個波長）。', setup: { y: 0, nm: 600, d: .2, L: 1, cover: false }, controls: ['y'], test: l => Math.abs(l.path() - 2) < .04, hint: '相鄰亮紋間距 3.0 mm，第 2 亮紋在哪裡？', done: '3.0 × 2 = 6.0 mm。' },
    bank: [{ stem: '楊氏雙狹縫實驗中', back: 'rule', hint: '亮紋是步調相同，差的是整數個波長。' }, { stem: '為什麼雙狹縫干涉實驗被視為', back: 'wave', hint: '粒子越加越多，會變少嗎？' }],
  },
  {
    id: 'doppler', top: [4, 7, 13], ch: 4, lab: 'doppler', chapter: '4-5 都卜勒效應', title: '救護車的歌', question: '救護車開過去之後，聲音怎麼變低了？', goal: '用波長的變化，說明聽到的音調為什麼會變。', origin: 'node-N15',
    predict: { story: '救護車從你面前開過去，警報聲突然變低。', q: '為什麼會變低？', setup: {}, opts: ['警報器自己換了聲音', '警報器沒變，是傳到耳朵的波變了', '因為離得比較遠，聲音比較小'], truth: 1, reveal: '警報器一直發出同樣的聲音，是傳到你這裡的波被拉長了。' },
    tries: ['車子不動，看兩邊的圈圈', '讓車子向右開，比較左右兩邊', '打開聲音，換站到另一邊聽'],
    op: { text: '你站在右邊。讓你聽到的警報聲變「低」。', setup: { mode: 'wave', u: 0, ear: 'R' }, controls: ['u', 'sound'], test: l => l.p.ear === 'R' && l.p.u <= -.2, hint: '要變低，波就要被拉長。車子應該靠近你，還是離開你？', done: '車子往左開，離你越來越遠，波長變長，音調就變低。' },
    bank: [{ stem: '救護車鳴笛駛近時', back: 'why', hint: '圈圈被擠近時，波長變短，頻率呢？' }, { stem: '關於聲波的基本性質', back: 'speed', hint: '每個選項都有兩個重點，兩個都對才算對。' }, { stem: '天文觀測發現多數遙遠星系', back: 'red', hint: '譜線往波長長的那邊移，代表靠近還是遠離？', bonus: true }],
    vault: { spot: '通訊天線', text: '① 救護車朝你開來　② 救護車離你而去　③ 車子不動，你跑向它　④ 你和車子都不動　⑤ 你坐在救護車上。', ask: '有幾種情況，聽到的音調會變高？', ans: 2, preset: { mode: 'wave', u: .4, ear: 'R' }, back: '只看你和車子是不是「互相接近」。' },
  },
  {
    id: 'energy', top: [2, 6, 11], ch: 5, lab: 'energy', chapter: '5-1・5-3 能量的形式與守恆', title: '滑板與能量', question: '比較重的人滑下來，會比較快嗎？', goal: '用能量守恆算出滑到底的速率。', origin: 'node-N09',
    predict: { story: '兩個人從一樣高的光滑坡道滑下來，一個輕、一個重。', q: '滑到最低點時，誰比較快？', setup: {}, opts: ['重的比較快', '輕的比較快', '一樣快'], truth: 2, reveal: '同樣的高度，滑到底的速率一樣，跟質量沒有關係。' },
    tries: ['出發高度調高，看底部的速率', '打開摩擦，看能量變成什麼', '換不同質量再滑一次'],
    op: { text: '光滑的軌道。調整出發高度，讓滑到最低點的速率剛好是 6 m/s。', setup: { mode: 'skate', h: 4, m: 2, fric: false, stop: 'low' }, controls: ['h'], test: l => Math.abs(Math.sqrt(20 * l.p.h) - 6) < .05, prog: l => `最低點速率 ${Math.sqrt(20 * l.p.h).toFixed(1)} m/s`, hint: '用 v² = 2gh：36 = 2 × 10 × h。', done: 'h = 36 ÷ 20 = 1.8 m。' },
    bank: [{ stem: '關於「功」的定義', back: 'perp', hint: '回想提著箱子水平走路。' }, { stem: '下列哪一種情境中，物體的「力學能', back: 'heat', hint: '找出沒有摩擦、沒有阻力、也沒有引擎在推的那一個。' }, { stem: '木箱沿「粗糙」斜面等速下滑', back: 'heat', hint: '等速代表動能沒有變。那減少的位能去哪了？', bonus: true }],
    vault: { spot: '燃料槽', text: '從 0.8 m 高的光滑坡道由靜止滑下，g = 10 m/s²。', ask: '滑到最低點的速率是幾 m/s？', ans: 4, preset: { mode: 'skate', h: 2, m: 2, stop: 'low' }, back: 'v² = 2 × 10 × 0.8 = 16。' },
  },
  {
    id: 'heat', top: [4, 7, 9], ch: 5, lab: 'heat', chapter: '5-2 熱與溫度', title: '分子在跳舞', question: '27 °C 變成 54 °C，算是兩倍熱嗎？', goal: '分清楚熱和溫度，會用絕對溫度。', origin: 'node-N10',
    predict: { story: '100 公克的水和 100 公克的鐵，給一樣多的熱。', q: '誰會變得比較燙？', setup: {}, opts: ['水', '鐵', '一樣'], truth: 1, reveal: '鐵。水的比熱大，很難升溫。' },
    tries: ['給水和鐵一樣多的熱', '把熱鐵塊放進冷水', '把氣體加熱到 500 °C'],
    op: { text: '氣體現在是 27 °C。讓分子的平均動能剛好變成 2 倍。', setup: { mode: 'gas', c: 27 }, controls: ['c'], test: l => l.K() === 600, prog: l => '現在是 ' + (l.K() / 300).toFixed(2) + ' 倍', hint: '先換成絕對溫度：27 °C 是 300 K，2 倍是 600 K，再換回攝氏。', done: '600 − 273 = 327 °C，不是 54 °C。' },
    bank: [{ stem: '「比熱」的物理意義', back: 's', hint: '是「溫度升高 1 度需要多少熱」。' }, { stem: '將高溫鐵塊投入低溫水中', back: 'eq', hint: '熱往哪邊流？什麼時候停？' }, { stem: '從微觀角度來看，「絕對溫度」', back: 'gas', hint: '溫度升高時，分子的什麼變大了？' }, { stem: '密閉容器內的理想氣體由', back: 'ke', hint: '先把兩個溫度都換成 K，再相除。' }, { stem: '質量相同的水塊與鐵塊', back: 's', hint: '比熱大代表難升溫，和傳熱快慢無關。', bonus: true }],
  },
  {
    id: 'eff', top: [2, 4, 8], ch: 5, lab: 'eff', chapter: '5-3 能量轉換與效率', title: '不見的能量', question: '能量明明守恆，為什麼還要省電？', goal: '會算效率，並知道能量為什麼會「退化」。', origin: 'node-N12',
    predict: { story: '一台機器輸入 100 J，有用的輸出只有 40 J。', q: '另外 60 J 去哪了？', setup: {}, opts: ['消失了', '變成熱散掉了', '存在機器裡'], truth: 1, reveal: '變成廢熱散到四周，總量還是 100 J。' },
    tries: ['改變效率，看廢熱', '轉換兩次，看剩多少', '讓熱從冷的地方流到熱的地方'],
    op: { text: '第一次轉換的效率固定 50%。調整第二次，讓總效率是 40%。', setup: { mode: 'two', e1: 50, e2: 30 }, controls: ['e2'], test: l => l.p.e1 === 50 && Math.abs(l.out() - 40) < .1, prog: l => '現在總效率 ' + l.out().toFixed(0) + '%', hint: '總效率是相乘：0.5 × ？ = 0.4。', done: '0.5 × 0.8 = 0.4。' },
    bank: [{ stem: '下列何者是熱力學第二定律', back: 'law2', hint: '熱會自己從冷的流到熱的嗎？' }, { stem: '「能量退化」指的是', back: 'degrade', hint: '總量有變少嗎？變成了什麼？' }, { stem: '抽蓄水力發電廠在離峰時', back: 'pump', hint: '放進去 100，拿回來會超過 100 嗎？', bonus: true }],
  },
  {
    id: 'nuke', top: [1, 3, 7], ch: 5, lab: 'nuke', chapter: '5-4 質能互換與核能', title: '一公克的力量', question: '太陽為什麼可以燒這麼久？', goal: '用質量虧損說明核能從哪裡來。', origin: 'node-N13',
    predict: { story: '一個鈾原子核分裂成好幾塊。把所有碎片都收集起來秤重。', q: '總質量和分裂前比？', setup: {}, opts: ['一樣重', '輕一點點', '重一點點'], truth: 1, reveal: '輕了一點點，少掉的質量變成能量。' },
    tries: ['讓連鎖反應擴散，再插入控制棒', '比較核分裂和核融合', '讓 0.1 公克的質量消失'],
    op: { text: '調整消失的質量，讓放出的能量剛好是 4.5 × 10¹³ J。', setup: { mode: 'mass', dm: 0 }, controls: ['dm'], test: l => Math.abs(l.p.dm - .5) < .01, hint: '1 公克是 9 × 10¹³ J，一半的能量要多少質量？', done: '0.5 公克就有這麼多能量。' },
    bank: [{ stem: '質能互換關係式', back: 'emc', hint: 'Δm 是「消失的」質量，不是全部的質量。' }, { stem: '核能發電廠釋放巨大能量', back: 'mass', hint: '跟燃燒有關嗎？天平往哪邊歪？' }, { stem: '關於核分裂與核聚變', back: 'cmp', hint: '太陽用哪一種？現在的電廠用哪一種？（核聚變就是核融合）', bonus: true }],
  },
  {
    id: 'black', top: [3, 6, 8], ch: 6, lab: 'black', chapter: '6-1 黑體輻射', title: '星星的顏色', question: '藍色的星和紅色的星，哪一顆比較熱？', goal: '用溫度解釋發光的顏色，認識能量量子化。', origin: 'node-N28',
    predict: { story: '夜空裡有紅色的星，也有藍白色的星。', q: '哪一種表面比較熱？', setup: {}, opts: ['紅色的', '藍白色的', '顏色和溫度無關'], truth: 1, reveal: '藍白色的比較熱，因為溫度越高，最強的波長越短。' },
    tries: ['從 3000 K 加到 7000 K', '打開古典物理的預測', '增加地球的溫室氣體'],
    op: { text: '調整溫度，讓最強的波長剛好是 500 nm。', setup: { mode: 'star', T: 3000, old: false }, controls: ['T'], test: l => l.p.T === 6000, hint: '3000 K 時是 1000 nm。波長要變一半，溫度要變幾倍？', done: '6000 K，差不多就是太陽表面的溫度。' },
    bank: [{ stem: '在十九世紀末，古典物理', back: 'hf', hint: '普朗克假設能量不是連續的。' }, { stem: '關於地球的能量平衡', back: 'gh', hint: '溫室氣體擋的是可見光還是紅外線？' }],
  },
  {
    id: 'photo', top: [3, 9, 11], ch: 6, lab: 'photo', chapter: '6-1 光電效應', title: '把電子打出來', question: '光夠亮，就一定打得出電子嗎？', goal: '說明光的顏色和亮度，各自決定了什麼。', origin: 'node-N23',
    predict: { story: '用紅光照一塊金屬板，沒有電子跑出來。', q: '怎麼做才能讓電子跑出來？', setup: {}, opts: ['把紅光開到最亮', '照久一點，讓能量累積', '再亮、再久都沒用，要換顏色'], truth: 2, reveal: '紅光再亮、照再久都沒用，換成頻率比較高的光就可以。' },
    tries: ['紅光開到最強', '慢慢換顏色，找到剛好有電子的地方', '同一種光，換三種金屬'],
    op: { text: '金屬乙的電子脫離需要 3 eV。讓電子的最大動能是 1.5 eV，而且平均每秒跑出 8 個。', setup: { W: 'b', E: 2, I: 1 }, controls: ['E', 'I'], test: l => l.p.W === 'b' && Math.abs(l.Ek() - 1.5) < .01 && l.p.I === 8, prog: l => l.can() ? `最大動能 ${l.Ek().toFixed(1)} eV，每秒 ${l.p.I} 個` : '還沒有電子跑出來', hint: '光子能量 = 脫離需要的 + 剩下的動能。個數由光的強度決定。', done: '3 + 1.5 = 4.5 eV 決定動能，強度 8 決定個數，兩件事分開管。' },
    bank: [{ stem: '愛因斯坦光電效應方程', back: 'W', hint: '光子的能量先用掉一部分離開金屬，剩下的才變成動能。' }, { stem: '光電效應實驗中，增強入射光的「強度」', back: 'int', hint: '強度變大，是光子變多，還是每顆光子的能量變大？' }, { stem: '關於光電效應實驗及其意義', back: 'why', hint: '先看頻率夠不夠，再看強度。', bonus: true }],
    vault: { spot: '太陽能板', text: '每顆光子的能量是 10 eV，照在功函數 3 eV 的金屬上。', ask: '跑出來的電子，最大動能是幾 eV？', ans: 7, preset: { W: 'b', E: 5, I: 3 }, back: '光子的能量減掉脫離需要的能量。' },
  },
  {
    id: 'matter', top: [4, 6, 8], ch: 6, lab: 'matter', chapter: '6-2・6-3 物質波', title: '電子的波紋', question: '電子是一顆一顆的，怎麼會有波？', goal: '用雙狹縫實驗說明波粒二象性。', origin: 'node-N25',
    predict: { story: '把電子一顆一顆射向兩條細縫，累積幾千顆。', q: '屏幕上會看到什麼？', setup: {}, opts: ['兩堆點', '平均散開的點', '一條一條的條紋'], truth: 2, reveal: '出現條紋，表示電子也有波動性。' },
    tries: ['一顆一顆慢慢射', '改變電子的速率', '一次射 1000 顆'],
    op: { text: '電子的速率是 4 倍，條紋太密了。讓條紋間距變成現在的 2 倍寬，再射至少 500 顆確認。', setup: { v: 4, what: 'e' }, controls: ['v', 'many'], test: l => l.p.v === 2 && l.n() >= 500, hint: '間距和波長成正比，波長和速率成反比。', done: '速率從 4 倍降到 2 倍，波長變 2 倍，條紋就變 2 倍寬。' },
    bank: [{ stem: '德布羅意提出的「物質波」', back: 'lam', hint: '波長和質量、速率有什麼關係？' }, { stem: '為什麼日常生活中的棒球', back: 'ball', hint: '不是沒有波，是波長怎樣？' }, { stem: '關於電子雙狹縫干涉實驗', back: 'stripe', hint: '一顆一顆射，條紋還在嗎？', bonus: true }],
  },
  {
    id: 'spectrum', top: [2, 3, 8], ch: 6, lab: 'spectrum', chapter: '6-4 原子光譜', title: '原子的指紋', question: '沒去過太陽，怎麼知道上面有什麼？', goal: '用能階解釋原子光譜。', origin: 'node-N24',
    predict: { story: '讓氫氣發光，再用三稜鏡把光分開。', q: '會看到什麼？', setup: {}, opts: ['完整的彩虹', '只有幾條細細的線', '一片白色'], truth: 1, reveal: '只有幾條線，因為電子只能待在特定的能階。' },
    tries: ['讓電子從不同樓層跳下來', '換成鈉，比較譜線', '用不對的能量射入光子'],
    op: { text: '讓氫原子放出 486 nm 的藍綠光。', setup: { mode: 'emit', el: 'H', up: 3, lo: 2 }, controls: ['up', 'lo', 'go'], test: l => !!l.last() && Math.abs(l.last().l - 486) < 2, hint: '能階差 = 1240 ÷ 486 ≈ 2.55 eV。哪兩層差這麼多？', done: '從第 4 層跳到第 2 層，差 2.55 eV。' },
    bank: [{ stem: '依波耳的原子模型', back: 'step', hint: '電子可以停在兩層中間嗎？' }, { stem: '為什麼每種元素的原子光譜', back: 'finger', hint: '兩個重點：為什麼是線、為什麼位置不同。' }, { stem: '關於原子能階與光子的吸收', back: 'abs', hint: '能量差一點點，原子會吸收嗎？', bonus: true }],
  },
];
;
/* js/t2/labs3.js */
/*
 * 普通版第 3 章的實驗台：move2 運動、force2 力、fric2 彈簧與摩擦、grav2 重力與衛星。
 * 為了好算，重力加速度一律取 10 m/s²。
 */
(function () {
  const { C, pen, clamp } = WL, RED = '#C2491A', neg = v => String(v).replace('-', '−'), G = 10;
  /** 座標圖：回傳換算用的 X、Y */
  const axes = (g, b, o) => {
    const X = v => b.x + (v - (o.x0 || 0)) / (o.x1 - (o.x0 || 0)) * b.w, Y = v => b.y + b.h - (v - (o.y0 || 0)) / (o.y1 - (o.y0 || 0)) * b.h; g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(b.x, b.y, b.w, b.h);
    for (let v = o.x0 || 0; v <= o.x1 + 1e-9; v += o.dx) { pen.line(g, X(v), b.y, X(v), b.y + b.h, '#E4E8F5', 1); pen.text(g, neg(+v.toFixed(2)), X(v), Y(Math.max(0, o.y0 || 0)) + 13, { align: 'center', size: 12.500, color: C.muted }); }
    for (let v = o.y0 || 0; v <= o.y1 + 1e-9; v += o.dy) { pen.line(g, b.x, Y(v), b.x + b.w, Y(v), v ? '#E4E8F5' : '#5B6685', v ? 1 : 2); if (v) pen.text(g, neg(+v.toFixed(2)), b.x - 6, Y(v), { align: 'right', size: 12.500, color: C.muted }); }
    pen.line(g, b.x, b.y, b.x, b.y + b.h, '#5B6685', 2); pen.text(g, o.yl, b.x + 7, b.y - 11, { size: 13, w: 700, color: o.yc || RED }); pen.text(g, o.xl, b.x + b.w, b.y + b.h + 36, { align: 'right', size: 13, w: 700, color: C.blue }); return { X, Y };
  };
  const curve = (g, A, f, a, b, col, w) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const t = a + (b - a) * i / 60; g[i ? 'lineTo' : 'moveTo'](A.X(t), A.Y(f(t))); } g.strokeStyle = col; g.lineWidth = w || 4; g.lineJoin = 'round'; g.stroke(); };
  const poly = (g, pts, col) => { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fillStyle = col; g.fill(); };
  const car = (g, x, y, s, col, mood) => { g.save(); g.translate(x, y); g.scale(s, s); if (mood) WL.drawBird(g, mood, 0, -20, 50); g.fillStyle = col; g.beginPath(); g.roundRect(-32, -26, 64, 17, 8); g.fill(); [-18, 18].forEach(d => { pen.dot(g, d, -7, 7.500, C.ink); pen.dot(g, d, -7, 2.800, '#fff'); }); g.restore(); };
  const ball = (g, x, y, r, a) => { g.globalAlpha = a == null ? 1 : a; pen.dot(g, x, y, r, C.orange, '#fff'); g.globalAlpha = 1; };

  // ───────── 運動 ─────────
  WL.labs.move2 = () => {
    let run = false, turn = 0, was = false; const TE = { trip: 8, chase: 15, fall: 4, area: 5 };
    const lab = WL.lab({
      note: '重力加速度取 10 m/s²，不計空氣阻力。車子和球的大小沒有按比例。',
      p: { mode: 'trip', t: 0, v0: 4, a: 2, ta: 4, vu: 0 },
      controls: [
        { key: 'mode', type: 'seg', label: '實驗台', options: [['trip', '來回走'], ['area', '拆面積'], ['chase', '追車'], ['fall', '丟球']] },
        { key: 't', type: 'range', label: '時間 t', min: 0, max: 15, step: .1, unit: '秒', color: C.blue },
        { key: 'v0', type: 'range', label: '初速 v₀', min: 0, max: 8, step: 1, unit: 'm/s', color: C.blue },
        { key: 'a', type: 'range', label: '加速度 a', min: 0, max: 4, step: 1, unit: 'm/s²', color: C.orange },
        { key: 'ta', type: 'range', label: '匪車的加速度', min: 2, max: 6, step: .2, unit: 'm/s²', color: C.orange },
        { key: 'vu', type: 'range', label: '往上丟的速度', min: 0, max: 20, step: 5, unit: 'm/s', color: C.orange },
        { key: 'go', type: 'button', label: '出發', act: l => l.go() },
      ],
      end: () => lab.p.mode === 'fall' ? (lab.p.vu ? lab.p.vu / 5 : 3) : TE[lab.p.mode], over: () => lab.p.t >= lab.end() - .01,
      go() { lab.p.t = 0; run = true; }, reset() { run = lab.p.mode !== 'area'; if (run && lab.p.t >= lab.end()) lab.p.t = 0; },
      onParam(k) { if (k.includes('t')) { run = false; lab.p.t = Math.min(lab.p.t, lab.end()); } else if (k.includes('mode')) { lab.p.t = lab.p.mode === 'area' ? 3 : 0; run = lab.p.mode !== 'area'; } else if (k.includes('vu') || k.includes('ta')) lab.go(); },
      // x–t 圖那一步：先讓路從橫的轉成直的，當作圖的直軸，再出發
      update(dt) { const up = lab.p.mode === 'trip' && lab.on('xt'); if (up && !was) turn = WL.reduced && WL.reduced() ? 1 : 0; was = up; if (up && turn < 1) { turn = Math.min(1, turn + dt / 1.500); return; } if (!run || (lab.see && lab.see.includes('hold'))) return; lab.p.t += dt * (lab.p.mode === 'chase' ? 1.700 : lab.p.mode === 'fall' ? .8 : 1.200); if (lab.p.t >= lab.end()) { lab.p.t = lab.end(); run = false; } },
      x: t => t <= 4 ? 2 * t : 8 - (t - 4), y: t => lab.p.vu ? lab.p.vu * t - 5 * t * t : 45 - 5 * t * t,
      v1: t => lab.p.v0 + lab.p.a * t, dist: () => lab.p.v0 * lab.p.t + .5 * lab.p.a * lab.p.t ** 2,
      thief(t) { const a = lab.p.ta, q = 40 / a; return 250 + (t < q ? .5 * a * t * t : .5 * a * q * q + 40 * (t - q)); }, vth: t => Math.min(40, lab.p.ta * t), gap: t => lab.thief(t) - 40 * t, low: () => lab.gap(40 / lab.p.ta),
      draw(g, W, H) { g.save(); lab[lab.p.mode](g, W, H, W < 520); g.restore(); },
      trip(g, W, H, s) {
        if (lab.on('xt')) { lab.xt(g, W, H, s); return; }
        const t = lab.p.t, pad = s ? 30 : 60, ry = H * .56, X = v => pad + v / 10 * (W - pad * 2); g.fillStyle = '#D5DBEE'; g.beginPath(); g.roundRect(10, ry, W - 20, 9, 5); g.fill();
        for (let m = 0; m <= 10; m += 2) { pen.line(g, X(m), ry + 9, X(m), ry + 17, '#8993B0', 2); pen.text(g, m + (m === 10 ? ' m' : ''), X(m), ry + 29, { align: 'center', size: 13, color: C.muted }); }
        const x = lab.x(t); if (lab.on('path')) { const y = ry - (s ? 58 : 78); pen.line(g, X(0), y, X(Math.min(8, 2 * t)), y, C.orange, 6); if (t > 4) { pen.line(g, X(8), y, X(8), y - 15, C.orange, 6); pen.line(g, X(8), y - 15, X(x), y - 15, C.orange, 6); } pen.text(g, `走過的路 ${(t <= 4 ? 2 * t : 8 + t - 4).toFixed(1)} m`, X(0), y - (t > 4 ? 33 : 18), { size: 15, w: 800, color: RED }); }
        if (lab.on('disp') && x > .3) { const y = ry + 50; pen.arrow(g, X(0), y, X(x), y, C.brand, 6); pen.text(g, `位移 ${x.toFixed(1)} m（向右）`, X(0), y + 19, { size: 15, w: 800, color: C.brand }); }
        car(g, X(x), ry, s ? .72 : .95, C.brand, t >= 8 ? 'happy' : 'joy');
      },
      xt(g, W, H, s) {
        const t = lab.p.t, x = lab.x(t), k = 1 - Math.pow(1 - turn, 3), rx = s ? 58 : 118, b = { x: s ? 112 : 218, y: s ? 78 : 92 }; b.w = W - b.x - (s ? 22 : 48); b.h = H - b.y - (s ? 48 : 58);
        g.globalAlpha = k * k; const A = axes(g, b, { x1: 8, dx: 1, y1: 8, dy: 2, xl: 't（秒）', yl: '位置 x（m）' }); g.globalAlpha = 1;
        // 路：以起點為軸，從水平轉到鉛直；轉好以後刻度和直軸一樣高
        const th = k * Math.PI / 2, L = (W - rx - 70) / 8 * (1 - k) + b.h / 8 * k, P = m => [rx + m * L * Math.cos(th), A.Y(0) - m * L * Math.sin(th)], n = [Math.sin(th), Math.cos(th)], w = s ? 13 : 17;
        g.save(); g.lineCap = 'round'; pen.line(g, ...P(0), ...P(8.300), '#D5DBEE', w * 2); g.restore(); pen.line(g, ...P(0), ...P(8.300), '#fff', 2.500, [10, 10]);
        for (let m = 0; m <= 8; m += 2) { const [px, py] = P(m), q = w + 6; pen.line(g, px - n[0] * w, py + n[1] * w, px - n[0] * q, py + n[1] * q, '#8993B0', 2); pen.text(g, m ? m + ' m' : '起點', px - n[0] * (q + 4), py + n[1] * (q + 12), { align: k > .5 ? 'right' : 'center', size: s ? 12 : 13, color: C.muted }); }
        const [bx, by] = P(x);
        if (turn >= 1) {
          pen.line(g, bx + 20, by, A.X(t), by, C.orange, 2.500, [6, 6]); pen.now(g, A.X(t), by, A.Y(0), t);
          curve(g, A, lab.x, 0, Math.min(4, t), C.brand); if (t > 4) curve(g, A, lab.x, 4, t, C.orange); pen.dot(g, A.X(t), by, 8, C.orange, '#fff');
        }
        const z = s ? 44 : 58; WL.drawBird(g, t >= 8 ? 'happy' : 'joy', bx, by + z * .46, z);
        if (lab.on('sl') && t >= 8) { pen.text(g, '往右上斜', A.X(1.200), A.Y(5.600), { align: 'center', size: 14, w: 800, color: C.brand }); pen.text(g, '往右下斜', A.X(6.700), A.Y(7.200), { align: 'center', size: 14, w: 800, color: RED }); }
      },
      area(g, W, H, s) {
        const { t, v0, a } = lab.p, b = { x: s ? 42 : 70, y: s ? 96 : 92, w: W - (s ? 62 : 120), h: H - (s ? 146 : 160) }, A = axes(g, b, { x1: 5, dx: 1, y1: 28, dy: 4, xl: 't（秒）', yl: 'v（m/s）' }), v = lab.v1(t);
        if (lab.see && lab.on('under')) poly(g, [[A.X(0), A.Y(0)], [A.X(0), A.Y(v0)], [A.X(t), A.Y(v)], [A.X(t), A.Y(0)]], 'rgba(255,200,61,.42)'); if (lab.on('sq')) poly(g, [[A.X(0), A.Y(0)], [A.X(0), A.Y(v0)], [A.X(t), A.Y(v0)], [A.X(t), A.Y(0)]], 'rgba(57,95,233,.25)'); if (lab.on('tri')) poly(g, [[A.X(0), A.Y(v0)], [A.X(t), A.Y(v)], [A.X(t), A.Y(v0)]], 'rgba(255,121,63,.38)');
        curve(g, A, lab.v1, 0, t, C.brand, 5); pen.now(g, A.X(t), A.Y(v), A.Y(0), t); pen.dot(g, A.X(t), A.Y(v), 8, C.orange, '#fff'); pen.text(g, `${v} m/s`, A.X(t) + (t > 4.300 ? -6 : 0), A.Y(v) - 20, { align: t > 4.300 ? 'right' : 'center', size: 15, w: 800, color: RED }); pen.text(g, `v₀ = ${v0}`, A.X(0) + 8, A.Y(v0) - (v > v0 ? 30 : 13), { size: 14, w: 800, color: C.blue });
        if (lab.on('sqV') && v0 > 1) pen.text(g, `長方形 ${v0} × ${t.toFixed(0)} = ${(v0 * t).toFixed(0)}`, A.X(t / 2), A.Y(v0 / 2), { align: 'center', size: s ? 13 : 15, w: 800 }); if (lab.on('triV') && a) pen.text(g, `三角形 ${(.5 * a * t * t).toFixed(0)}`, A.X(t * .7), A.Y(v0 + a * t * .3), { align: 'center', size: s ? 13 : 15, w: 800 });
        if (lab.on('dv') && a) pen.dim(g, A.X(t) + 15, A.Y(v0), A.X(t) + 15, A.Y(v), `多了 ${a} × ${t.toFixed(0)} = ${a * t}`, RED, { side: 10 });
      },
      chase(g, W, H, s) {
        const t = lab.p.t, pad = s ? 26 : 44, ry = H * (s ? .33 : .31), X = v => pad + v / 860 * (W - pad * 2), P = 40 * t, Q = lab.thief(t); g.fillStyle = '#D5DBEE'; g.beginPath(); g.roundRect(8, ry, W - 16, 9, 5); g.fill(); for (let m = 0; m <= 800; m += 200) { pen.line(g, X(m), ry + 9, X(m), ry + 16, '#8993B0', 2); pen.text(g, m + (m === 800 ? ' m' : ''), X(m), ry + 28, { align: 'center', size: 12.500, color: C.muted }); }
        const k = s ? .42 : .6; car(g, X(P), ry, k, C.blue, 'joy'); pen.text(g, '警車', X(P), ry - (s ? 46 : 62), { align: 'center', size: 13, w: 800, color: C.blue }); car(g, X(Q), ry, k, C.orange); pen.text(g, '匪車', X(Q), ry - (s ? 24 : 30), { align: 'center', size: 13, w: 800, color: RED }); if (lab.on('gap')) pen.dim(g, X(P), ry + 46, X(Q), ry + 46, `相距 ${lab.gap(t).toFixed(0)} m`, C.brand, { side: 14 });
        const b = { x: pad + 14, y: ry + 98, w: W - pad * 2 - 20 }; b.h = H - b.y - 50; const A = axes(g, b, { x1: 15, dx: s ? 5 : 1, y1: 50, dy: 10, xl: 't（秒）', yl: 'v（m/s）' }); curve(g, A, () => 40, 0, t, C.blue); curve(g, A, lab.vth, 0, t, C.orange); pen.now(g, A.X(t), 40 > lab.vth(t) ? A.Y(40) : A.Y(lab.vth(t)), A.Y(0), t); pen.dot(g, A.X(t), A.Y(40), 7, C.blue, '#fff'); pen.dot(g, A.X(t), A.Y(lab.vth(t)), 7, C.orange, '#fff');
      },
      fall(g, W, H, s) {
        const { t, vu } = lab.p, top = 50, gr = lab.on('vt'), x = W * (gr ? (s ? .31 : .25) : .5), rl = s ? 40 : 62, y0 = H - 46, Y = v => y0 - v / top * (y0 - 78); g.fillStyle = '#A5DDA6'; g.fillRect(0, y0, W, H - y0); for (let m = 0; m <= 50; m += 10) { pen.line(g, x - rl - 10, Y(m), x - rl, Y(m), '#8993B0', 2); pen.text(g, m + ' m', x - rl - 15, Y(m), { align: 'right', size: 13, color: C.muted }); } pen.line(g, x - rl, Y(0), x - rl, Y(50), '#8993B0', 2);
        for (let k = 0; k <= Math.floor(t + 1e-6); k++) { ball(g, x, Y(lab.y(k)), 11, .32); if (lab.on('sec')) pen.text(g, `${k} 秒`, x + 20, Y(lab.y(k)), { size: 13, w: 700, color: C.muted }); if (lab.on('seg') && k && !vu) pen.dim(g, x + 74, Y(lab.y(k - 1)) + 3, x + 74, Y(lab.y(k)) - 3, `${10 * k - 5} m`, RED, { side: 10 }); }
        ball(g, x, Y(lab.y(t)), 13); const v = vu - G * t; if (lab.on('vel') && Math.abs(v) > .5) pen.arrow(g, x - 22, Y(lab.y(t)), x - 22, Y(lab.y(t)) - v * 2.200, C.brand, 5); if (lab.on('acc')) { pen.arrow(g, x + 22, Y(lab.y(t)), x + 22, Y(lab.y(t)) + 34, C.green, 5); pen.text(g, 'g', x + 31, Y(lab.y(t)) + 22, { size: 15, w: 800, color: C.green }); }
        if (!gr) return; const b = { x: W * (s ? .58 : .52), y: 96, w: W * (s ? .36 : .42), h: H - 190 }, e = lab.end(), A = axes(g, b, { x1: e, dx: 1, y0: vu ? -20 : -30, y1: vu ? 20 : 0, dy: 10, xl: 't（秒）', yl: 'v（向上為正）' }); curve(g, A, q => vu - G * q, 0, t, C.brand); pen.now(g, A.X(t), A.Y(v), A.Y(0), t); pen.dot(g, A.X(t), A.Y(v), 7, C.orange, '#fff');
      },
      readouts: () => { const { t, mode, vu } = lab.p; return { trip: () => [['時間', t.toFixed(1) + ' 秒', C.blue, 'tR'], ['離起點', lab.x(t).toFixed(1) + ' m', C.brand, 'xR']], area: () => [['末速 v', lab.v1(t) + ' m/s', RED, 'vR'], ['位移', lab.dist().toFixed(0) + ' m', C.brand, 'dR']], chase: () => [['時間', t.toFixed(1) + ' 秒', C.blue, 'tR'], ['匪車速率', lab.vth(t).toFixed(0) + ' m/s', RED, 'vR'], ['相距', lab.gap(t).toFixed(0) + ' m', C.brand, 'gR']], fall: () => [['時間', t.toFixed(1) + ' 秒', C.blue, 'tR'], [vu ? '高度' : '落下的距離', (vu ? lab.y(t) : 45 - lab.y(t)).toFixed(0) + ' m', C.brand, 'hR'], ['速率', Math.abs(vu - G * t).toFixed(0) + ' m/s', RED, 'vR']] }[mode](); },
      describe: () => ({ trip: `水宮鳥走了 ${lab.p.t.toFixed(1)} 秒，離起點 ${lab.x(lab.p.t).toFixed(1)} 公尺。`, area: `速度時間圖，初速 ${lab.p.v0}，加速度 ${lab.p.a}，經過 ${lab.p.t} 秒。`, chase: `警車追匪車，第 ${lab.p.t.toFixed(1)} 秒相距 ${lab.gap(lab.p.t).toFixed(0)} 公尺。`, fall: `球在第 ${lab.p.t.toFixed(1)} 秒，高度 ${lab.y(lab.p.t).toFixed(0)} 公尺。` })[lab.p.mode],
    });
    return lab;
  };

  // ───────── 力 ─────────
  WL.labs.force2 = () => {
    let t = 0, y = 0, v = 0, rec = [], vt = 0; const K = .24;      // 阻力 = K v²，60 kg 的終端速率是 50 m/s
    const lab = WL.lab({
      note: '重力加速度取 10 m/s²。跳傘的阻力用 kv² 的簡化模型，數字是示意值。',
      p: { mode: 'lift', a: 0, up: false, M: 60 },
      controls: [
        { key: 'mode', type: 'seg', label: '實驗台', options: [['lift', '電梯'], ['pair', '桌上的蘋果'], ['sky', '跳傘']] },
        { key: 'a', type: 'range', label: '電梯的加速度（向上為正）', min: -10, max: 5, step: 1, unit: 'm/s²', color: C.brand },
        { key: 'up', type: 'toggle', label: '讓電梯等速往上' },
        { key: 'M', type: 'seg', label: '跳傘的人', options: [[60, '60 kg'], [100, '100 kg']] },
        { key: 'go', type: 'button', label: '再跳一次', act: l => l.reset() },
      ],
      N: () => 50 * (G + lab.p.a), vmax: () => Math.sqrt(lab.p.M * G / K), drag: () => K * vt * vt, steady: () => vt > lab.vmax() * .985,
      reset() { t = 0; vt = 0; rec = [[0, 0]]; v = 0; }, onParam(k) { if (k.includes('M') || k.includes('mode')) lab.reset(); if (k.includes('a')) { v = 0; if (lab.p.a) lab.p.up = false; } if (k.includes('up') && lab.p.up) lab.p.a = 0; },
      update(dt) { t += dt; if (lab.p.mode === 'lift') { v = lab.p.up ? 2 : clamp(v + lab.p.a * dt * .5, -5, 5); if (!lab.p.a && !lab.p.up) v = 0; y += v * dt * 60; } if (lab.p.mode === 'sky') { const n = 8, h = dt * 3 / n; if (rec[rec.length - 1][0] < 20) { for (let i = 0; i < n; i++) vt += (G - K * vt * vt / lab.p.M) * h; const T = rec[rec.length - 1][0] + dt * 3; rec.push([Math.min(20, T), vt]); } y += vt * dt * 4; } },
      draw(g, W, H) { g.save(); lab[lab.p.mode](g, W, H, W < 520); g.restore(); },
      lift(g, W, H, s) {
        const w = Math.min(250, W * .5), x = W * (s ? .32 : .36), top = 74, h = H - top - 24, yb = top + h - 34; g.fillStyle = '#E3E8F7'; g.fillRect(x - w / 2 - 16, 0, w + 32, H); for (let i = -1; i < 9; i++) { const q = ((i * 90 + y) % 810 + 810) % 810 - 60; pen.line(g, x - w / 2 - 16, q, x + w / 2 + 16, q, '#C3CBE4', 4); }
        g.fillStyle = '#fff'; g.strokeStyle = '#5B6685'; g.lineWidth = 5; g.beginPath(); g.roundRect(x - w / 2, top, w, h, 14); g.fill(); g.stroke(); if (lab.p.a > -10) pen.line(g, x, 0, x, top, '#5B6685', 5); else { pen.line(g, x, 0, x + 6, 26, '#5B6685', 5); pen.text(g, '纜線斷了', x + 16, 22, { size: 14, w: 800, color: '#C43D3D' }); }
        const fl = lab.p.a <= -10 ? 16 + 6 * Math.sin(t * 2) : 0; g.fillStyle = '#7E88A8'; g.beginPath(); g.roundRect(x - 52, yb, 104, 24, 7); g.fill(); pen.text(g, lab.on('N') ? lab.N() + ' N' : '？ N', x, yb + 12, { align: 'center', size: 15, w: 800, color: '#fff', halo: false }); WL.drawBird(g, lab.p.a <= -10 ? 'wow' : lab.p.a ? 'oops' : 'happy', x, yb - fl, s ? 86 : 108);
        const X = x + w / 2 + (s ? 34 : 56), m = H * .56, q = .16 * (s ? .8 : 1.100); pen.arrow(g, X, m, X, m + 500 * q, RED, 8); pen.text(g, '重力 500 N', X + 14, m + 54, { size: s ? 13 : 15, w: 800, color: RED }); if (lab.on('N')) { const n = lab.N(); if (n > 0) pen.arrow(g, X, m - 6, X, m - 6 - n * q, C.blue, 8); pen.text(g, n > 0 ? `正向力 ${n} N` : '正向力 0', X + 14, m - 48, { size: s ? 13 : 15, w: 800, color: C.blue }); }
        if (lab.p.a || lab.p.up) { const d = lab.p.up ? 1 : Math.sign(lab.p.a), X2 = x - w / 2 - (s ? 26 : 50); if (X2 > 20) { pen.arrow(g, X2, H * .5 + d * 30, X2, H * .5 - d * 30, C.green, 8); pen.text(g, lab.p.up ? '等速' : 'a', X2, H * .5 - d * 48, { align: 'center', size: 16, w: 800, color: C.green }); } }
      },
      pair(g, W, H, s) {
        const x = W * .42, ty = H * .5, ey = H * .86; g.fillStyle = '#A5DDA6'; g.beginPath(); g.ellipse(x, H + 90, W * .7, H * .24 + 60, 0, 0, 7); g.fill(); pen.text(g, '地球', W * .8, ey + 8, { align: 'center', size: 16, w: 800 }); g.fillStyle = '#B98352'; g.beginPath(); g.roundRect(x - 120, ty, 240, 16, 5); g.fill(); [-100, 88].forEach(d => { g.fillRect(x + d, ty + 14, 12, ey - ty - 26); }); pen.text(g, '桌子', x + 130, ty + 8, { size: 16, w: 800 });
        pen.dot(g, x, ty - 34, 34, '#E5483A', '#A8291E'); g.beginPath(); g.moveTo(x, ty - 66); g.quadraticCurveTo(x + 4, ty - 82, x + 14, ty - 84); g.strokeStyle = '#7D5A47'; g.lineWidth = 5; g.stroke(); const lb = (on, x1, y1, y2, c, n, side) => { if (!lab.on(on)) return; pen.arrow(g, x1, y1, x1, y2, c, 7); pen.pill(g, n, x1 + side, (y1 + y2) / 2, c, '#fff', s ? 13 : 14.500); };
        lb('W', x - 14, ty - 34, ty + 52, RED, '① 地球拉蘋果', -76); lb('N', x + 14, ty - 34, ty - 118, C.blue, '② 桌子撐蘋果', 80); lb('P', x + 52, ty + 4, ty + 74, '#7A5BD6', '③ 蘋果壓桌子', 78); lb('R', x - 20, ey + 10, ey - 66, C.green, '④ 蘋果拉地球', 78);
      },
      sky(g, W, H, s) {
        const gr = lab.on('vt'), x = W * (gr ? .24 : .5), cy = H * .46; g.fillStyle = '#DDEEFF'; g.fillRect(0, 0, gr ? W * .47 : W, H); for (let i = 0; i < 7; i++) { const q = (((i * 137 - y) % 640) + 640) % 640 - 60; g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(((i * 83) % 100) / 100 * (gr ? W * .4 : W) + 20, q, 34, 11, 0, 0, 7); g.fill(); }
        WL.drawBird(g, lab.steady() ? 'joy' : 'wow', x, cy + 40, lab.p.M > 60 ? 96 : 78); const q = .085 * (s ? .75 : 1); pen.arrow(g, x - 6, cy + 42, x - 6, cy + 42 + lab.p.M * G * q, RED, 7); pen.text(g, `重力 ${lab.p.M * G} N`, x + 8, cy + 72, { size: 14, w: 800, color: RED }); if (lab.on('D') && vt > 4) { pen.arrow(g, x - 6, cy - 44, x - 6, cy - 44 - lab.drag() * q, C.blue, 7); pen.text(g, `阻力 ${lab.drag().toFixed(0)} N`, x + 8, cy - 62, { size: 14, w: 800, color: C.blue }); }
        if (!gr) return; const b = { x: W * (s ? .6 : .56), y: 100, w: W * (s ? .35 : .39), h: H - 170 }, A = axes(g, b, { x1: 20, dx: 5, y1: 80, dy: 20, xl: 't（秒）', yl: '速率（m/s）' }); if (lab.on('free')) curve(g, A, q => Math.min(80, 10 * q), 0, 8, '#B9C3DA', 2.500); g.beginPath(); rec.forEach((r, i) => g[i ? 'lineTo' : 'moveTo'](A.X(r[0]), A.Y(r[1]))); g.strokeStyle = C.brand; g.lineWidth = 4.500; g.stroke();
      },
      readouts: () => lab.p.mode === 'lift' ? [['加速度', neg(lab.p.a) + ' m/s²', C.green, 'aR'], ['體重計讀數', lab.N() + ' N', C.blue, 'NR']] : lab.p.mode === 'sky' ? [['速率', vt.toFixed(0) + ' m/s', C.brand, 'vR'], ['加速度', Math.max(0, G - lab.drag() / lab.p.M).toFixed(1) + ' m/s²', C.green, 'aR']] : [],
      describe: () => lab.p.mode === 'lift' ? `電梯加速度 ${lab.p.a}，體重計讀數 ${lab.N()} 牛頓。` : lab.p.mode === 'sky' ? `跳傘的人質量 ${lab.p.M} 公斤，速率 ${vt.toFixed(0)} 公尺每秒。` : '蘋果放在桌上，桌子放在地球上。',
    });
    return lab;
  };

  // ───────── 彈簧與摩擦 ─────────
  WL.labs.fric2 = () => {
    let bv = 0, off = 0, tr = [], peak = 0; const FS = 15, FK = 12, sin = .5;
    const lab = WL.lab({
      note: '重力加速度取 10 m/s²。木箱 5 kg，最大靜摩擦力 15 N、動摩擦力 12 N，是示意值。拉繩、推桿都和水平夾 30 度。',
      p: { mode: 'fx', F: 0, pull: 0, way: 'pull' },
      controls: [
        { key: 'mode', type: 'seg', label: '實驗台', options: [['fx', '兩條彈簧'], ['ff', '拉箱子'], ['tilt', '行李箱']] },
        { key: 'F', type: 'range', label: '每條掛上的重量', min: 0, max: 5, step: 1, unit: 'N', color: C.orange },
        { key: 'pull', type: 'range', label: '拉力', min: 0, max: 30, step: 1, unit: 'N', color: C.orange },
        { key: 'way', type: 'seg', label: '怎麼移動行李箱', options: [['pull', '斜向上拉'], ['push', '斜向下推']] },
      ],
      moving: () => lab.p.pull > FS || bv > .02, f: () => lab.moving() ? FK : lab.p.pull, a: () => lab.moving() ? (lab.p.pull - FK) / 5 : 0, N: () => 50 + (lab.p.way === 'pull' ? -10 : 10), ft: () => +(lab.N() * FK / 50).toFixed(1), peak: () => peak, len: k => 10 + lab.p.F / k * 100,
      reset() { bv = 0; off = 0; tr = []; peak = 0; }, onParam(k) { if (k.includes('mode')) lab.reset(); if (k.includes('pull')) { if (!lab.moving()) peak = Math.max(peak, lab.p.pull); tr.push([lab.p.pull, lab.f()]); if (tr.length > 80) tr.shift(); } },
      update(dt) { if (lab.p.mode === 'ff') { bv = clamp(bv + lab.a() * dt * .5, 0, 6); if (lab.p.pull < FK && bv < .05) bv = 0; off += bv * dt * 60; } else if (lab.p.mode === 'tilt') off += dt * 40; },
      draw(g, W, H) { g.save(); lab[lab.p.mode](g, W, H, W < 520); g.restore(); },
      fx(g, W, H, s) {
        const gr = lab.on('gr'), F = lab.p.F, cx = W * (gr ? .24 : .5), dx = s ? 48 : 68, u = (H - 150) / 24, y0 = 86; pen.line(g, cx - dx - 40, y0, cx + dx + 40, y0, '#5B6685', 8); [['甲', 100, C.brand, -1], ['乙', 50, C.orange, 1]].forEach(([n, k, c, d]) => { const x = cx + d * dx, L = lab.len(k) * u; g.beginPath(); g.moveTo(x, y0); for (let i = 0; i <= 10; i++) g.lineTo(x + (i === 0 || i === 10 ? 0 : i % 2 ? 13 : -13), y0 + L * (i + .5) / 11); g.lineTo(x, y0 + L); g.strokeStyle = c; g.lineWidth = 4; g.stroke(); if (F) { g.fillStyle = '#F9A36E'; g.beginPath(); g.roundRect(x - 19, y0 + L, 38, 30, 6); g.fill(); pen.text(g, F + ' N', x, y0 + L + 15, { align: 'center', size: 14, w: 800, halo: false }); } pen.text(g, n, x, y0 - 18, { align: 'center', size: 17, w: 800, color: c }); if (lab.on('len')) pen.text(g, `全長 ${lab.len(k)} cm`, x, y0 + L + (F ? 46 : 18), { align: 'center', size: 13, w: 700, color: c }); });
        if (!gr) return; const b = { x: W * (s ? .58 : .54), y: 106, w: W * (s ? .37 : .4), h: H - 180 }, A = axes(g, b, { x1: 10, dx: 2, y1: 5, dy: 1, xl: '伸長 x（cm）', yl: '力 F（N）' }); [[100, C.brand, '甲'], [50, C.orange, '乙']].forEach(([k, c, n]) => { const e = F / k * 100; pen.line(g, A.X(0), A.Y(0), A.X(e), A.Y(F), c, 4.500); pen.dot(g, A.X(e), A.Y(F), 7, c, '#fff'); if (F > 2) pen.text(g, n, A.X(e) + 12, A.Y(F), { size: 15, w: 800, color: c }); });
      },
      ff(g, W, H, s) {
        const gr = lab.on('gr'), ry = gr ? H * (s ? .4 : .42) : H * .66, x = W * .42, sz = s ? 62 : 84, P = lab.p.pull; g.fillStyle = '#E0E5F4'; g.fillRect(0, ry, W, 14); for (let i = -1; i < 14; i++) { const q = ((i * 70 - off) % 910 + 910) % 910 - 40; pen.line(g, q, ry + 14, q - 14, ry + 28, '#B9C3DA', 3); } g.fillStyle = '#F9A36E'; g.strokeStyle = '#A84A1C'; g.lineWidth = 3; g.beginPath(); g.roundRect(x - sz / 2, ry - sz, sz, sz, 8); g.fill(); g.stroke(); pen.text(g, '5 kg', x, ry - sz / 2, { align: 'center', size: 16, w: 800, halo: false });
        const k = s ? 2.800 : 5; if (P) { pen.arrow(g, x + sz / 2, ry - sz / 2, x + sz / 2 + P * k, ry - sz / 2, RED, 8); pen.text(g, `拉力 ${P} N`, x + sz / 2 + 10, ry - sz / 2 - 20, { size: 14, w: 800, color: RED }); const f = lab.f(); pen.arrow(g, x - sz / 2, ry - 8, x - sz / 2 - f * k, ry - 8, C.blue, 8); if (lab.on('f')) pen.text(g, `${lab.moving() ? '動' : '靜'}摩擦力 ${f} N`, x - sz / 2 - 8, ry - 30, { align: 'right', size: 14, w: 800, color: C.blue }); } if (lab.moving()) pen.pill(g, lab.p.pull === FK ? '等速滑動' : lab.p.pull < FK ? '越滑越慢' : '越滑越快', x, ry - sz - 26, C.brand, '#fff', 14);
        if (!gr) return; const b = { x: s ? 46 : 80, y: ry + 72, w: W - (s ? 66 : 130) }; b.h = H - b.y - 42; const A = axes(g, b, { x1: 30, dx: 5, y1: 20, dy: 5, xl: '拉力（N）', yl: '摩擦力（N）', yc: C.blue }); const mx = Math.max(peak, ...tr.map(q => q[0]), P), st = Math.min(FS, mx); pen.line(g, A.X(0), A.Y(0), A.X(st), A.Y(st), C.brand, 4.500); if (mx > FS) { pen.line(g, A.X(FS), A.Y(FS), A.X(FS), A.Y(FK), C.brand, 2.500, [4, 4]); pen.line(g, A.X(FS), A.Y(FK), A.X(mx), A.Y(FK), C.orange, 4.500); } pen.dot(g, A.X(P), A.Y(lab.f()), 8, C.orange, '#fff');
      },
      tilt(g, W, H, s) {
        const up = lab.p.way === 'pull', ry = H * .72, x = W * .46, w = s ? 84 : 116, h = s ? 66 : 88, cy = ry - h; g.fillStyle = '#E0E5F4'; g.fillRect(0, ry, W, 14); for (let i = -1; i < 14; i++) { const q = ((i * 70 - off) % 910 + 910) % 910 - 40; pen.line(g, q, ry + 14, q - 14, ry + 28, '#B9C3DA', 3); } g.fillStyle = '#7A5BD6'; g.beginPath(); g.roundRect(x - w / 2, cy, w, h, 12); g.fill(); pen.text(g, '行李箱 50 N', x, cy + 20, { align: 'center', size: s ? 13 : 15, w: 800, color: '#fff', halo: false });
        const L = s ? 84 : 120, c = .866, X = up ? x + w / 2 : x - w / 2 - L * c, Y = up ? cy + 14 : cy + 14 - L * .5; if (up) pen.arrow(g, X, Y, X + L * c, Y - L * .5, RED, 8); else pen.arrow(g, X, Y, X + L * c, Y + L * .5, RED, 8); pen.text(g, `${up ? '拉' : '推'}力 20 N`, up ? X + L * .5 : X + 4, up ? Y - L * .5 - 8 : Y - 18, { size: 15, w: 800, color: RED });
        if (lab.on('part')) { const qx = up ? x + w / 2 : x - w / 2 - 10; pen.arrow(g, qx, cy + 14, qx, cy + 14 + (up ? -44 : 44), '#8A3FFC', 5); pen.text(g, up ? '往上提 10 N' : '往下壓 10 N', qx - 10, cy + (up ? -16 : 44), { size: 13, w: 800, color: '#8A3FFC', align: 'right' }); }
        if (lab.on('N')) { pen.arrow(g, x + 14, ry + 2 + lab.N() * (s ? .7 : 1), x + 14, ry + 2, C.blue, 7); pen.text(g, `地面撐 ${lab.N()} N`, x + 28, ry + 36, { size: 14, w: 800, color: C.blue }); } if (lab.on('f')) { pen.arrow(g, x - w / 2, ry - 6, x - w / 2 - lab.ft() * 5, ry - 6, C.green, 7); pen.text(g, `摩擦力 ${lab.ft()} N`, x - w / 2 - 8, ry + 30, { align: 'right', size: 14, w: 800, color: C.green }); }
      },
      readouts: () => ({ fx: () => [['掛上的重量', lab.p.F + ' N', RED, 'FR'], ['甲伸長', lab.p.F + ' cm', C.brand, 'x1R'], ['乙伸長', lab.p.F * 2 + ' cm', RED, 'x2R']], ff: () => [['拉力', lab.p.pull + ' N', RED, 'pR'], ['摩擦力', lab.f() + ' N', C.blue, 'fR'], ['加速度', lab.a().toFixed(1).replace('-', '−') + ' m/s²', C.green, 'aR']], tilt: () => [['地面撐住的力', lab.N() + ' N', C.blue, 'NR'], ['摩擦力', lab.ft() + ' N', C.green, 'fR']] })[lab.p.mode](),
      describe: () => ({ fx: `兩條彈簧各掛 ${lab.p.F} 牛頓。`, ff: `拉力 ${lab.p.pull} 牛頓，摩擦力 ${lab.f()} 牛頓。`, tilt: lab.p.way === 'pull' ? '斜向上拉行李箱。' : '斜向下推行李箱。' })[lab.p.mode],
    });
    return lab;
  };

  // ───────── 重力與衛星 ─────────
  WL.labs.grav2 = () => {
    let M = 0, S = 0, path = [], b = null, res = '', T0 = 0; const R0 = 1.250;
    const lab = WL.lab({
      note: '距離用「地球半徑 R」當單位，從地心量起。地面上重 900 N。星球、火箭和衛星的大小沒有按比例。',
      p: { mode: 'far', r: 1, v: .5, o: 2, big: false },
      controls: [
        { key: 'mode', type: 'seg', label: '實驗台', options: [['far', '離地球多遠'], ['gun', '山頂大砲'], ['sat', '人造衛星']] },
        { key: 'r', type: 'range', label: '離地心的距離', min: 1, max: 5, step: 1, unit: 'R', color: C.brand },
        { key: 'v', type: 'range', label: '射出的速率', min: .3, max: 1.300, step: .1, color: C.orange, fmt: v => v < .95 ? '慢 ' + (v * 10).toFixed(0) : v > 1.050 ? '快 ' + (v * 10).toFixed(0) : '剛好 10' },
        { key: 'go', type: 'button', label: '發射', act: l => l.fire() },
        { key: 'o', type: 'range', label: '軌道半徑（從地心量）', min: 1.200, max: 7, step: .1, unit: 'R', color: C.brand },
      ],
      W: () => 900 / lab.p.r ** 2, T: () => 24 * (lab.p.o / 6.600) ** 1.500, vs: () => 7.900 / Math.sqrt(lab.p.o), res: () => res,
      fire() { b = { x: 0, y: R0, vx: lab.p.v * Math.sqrt(1 / R0), vy: 0 }; path = [[0, R0]]; res = ''; T0 = 0; },
      reset() { M = 0; S = 0; b = null; path = []; res = ''; }, onParam(k) { if (k.includes('mode')) lab.reset(); if (k.includes('o')) M = S; if (k.includes('v')) { b = null; path = []; res = ''; } },
      update(dt) {
        if (lab.p.mode === 'sat') { const h = dt * 3; M += h / lab.T() * 2 * Math.PI; S += h / 24 * 2 * Math.PI; return; }
        if (lab.p.mode !== 'gun' || !b || res === 'hit') return; const n = 20, h = dt * 2.200 / n; for (let i = 0; i < n; i++) { const r = Math.hypot(b.x, b.y); if (r < 1) { res = 'hit'; break; } b.vx -= b.x / r ** 3 * h; b.vy -= b.y / r ** 3 * h; b.x += b.vx * h; b.y += b.vy * h; T0 += h; } path.push([b.x, b.y]); if (path.length > 900) path.shift(); if (!res && T0 > 8.600) res = lab.p.v > 1.050 ? 'oval' : 'circle';
      },
      earth(g, x, y, r, a) { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); q.addColorStop(0, '#8FD0FF'); q.addColorStop(1, '#2F6FE0'); pen.dot(g, x, y, r, q); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.translate(x, y); g.rotate(-(a || 0)); g.fillStyle = '#7CC98F'; [[.35, -.25, .42, .28], [-.45, .2, .34, .4], [.2, .62, .4, .2]].forEach(c => { g.beginPath(); g.ellipse(c[0] * r, c[1] * r, c[2] * r, c[3] * r, .4, 0, 7); g.fill(); }); g.restore(); },
      draw(g, W, H) { g.save(); lab[lab.p.mode](g, W, H, W < 520); g.restore(); },
      far(g, W, H, s) {
        const y = H * .52, u = (W - (s ? 60 : 110)) / 5.500, x0 = u * .55 + (s ? 16 : 34), X = r => x0 + r * u, r = lab.p.r; lab.earth(g, x0, y, u); pen.dot(g, x0, y, 4, '#fff'); pen.text(g, '地心', x0, y + 16, { align: 'center', size: 13, w: 700, color: '#fff', halo: false }); for (let k = 1; k <= 5; k++) { pen.line(g, X(k), y + u + 24, X(k), y + u + 34, '#8993B0', 2); pen.text(g, k + 'R', X(k), y + u + 48, { align: 'center', size: 14, w: 700, color: k === r ? C.brand : C.muted }); } pen.line(g, x0, y + u + 24, X(5), y + u + 24, '#8993B0', 2);
        if (lab.on('dist')) pen.dim(g, x0, y - u - 18, X(r), y - u - 18, `離地心 ${r}R`, C.brand); if (lab.on('high') && r > 1) pen.dim(g, X(1), y - u + 16, X(r), y - u + 16, `離地面 ${r - 1}R`, '#8A3FFC', { side: 14 }); WL.drawBird(g, 'wow', X(r) + (r === 1 ? 14 : 0), y + 24, s ? 44 : 62); const L = Math.max(10, lab.W() / 900 * u * .95); pen.arrow(g, X(r) - 8, y + 36, X(r) - 8 - L, y + 36, RED, 7); if (lab.on('W')) pen.text(g, `${lab.W() % 1 ? lab.W().toFixed(1) : lab.W()} N`, X(r), y + 58, { align: 'center', size: 15, w: 800, color: RED });
      },
      gun(g, W, H, s) {
        const u = Math.min(W * .24, H * .235), x = W / 2, y = H * .52, P = p => [x + p[0] * u, y - p[1] * u]; g.fillStyle = '#1D2147'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, (i * 10473) % 991 / 991 * H, i % 5 ? 1 : 1.700, 'rgba(255,255,255,.6)'); lab.earth(g, x, y, u); g.fillStyle = '#C6BDEB'; g.beginPath(); g.moveTo(x - u * .16, y - u * .97); g.lineTo(x, y - R0 * u + 3); g.lineTo(x + u * .16, y - u * .97); g.fill();
        g.beginPath(); path.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(p))); g.strokeStyle = '#FFC83D'; g.lineWidth = 3; g.stroke(); const q = P(b ? [b.x, b.y] : [0, R0]); if (b && res !== 'hit' && lab.on('Fg')) { const r = Math.hypot(b.x, b.y); pen.arrow(g, q[0], q[1], q[0] - b.x / r * 44, q[1] + b.y / r * 44, '#FF9A6B', 6); } pen.dot(g, q[0], q[1], 8, '#FF793F', '#fff'); if (res) pen.pill(g, { hit: '掉回地面', circle: '繞成一圈！', oval: '飛得更遠，軌道變橢圓' }[res], x, H - 34, '#fff', C.ink, 16);
      },
      sat(g, W, H, s) {
        const u = Math.min(W, H) * .062, x = W * .5, y = H * .53, r = lab.p.o * u; g.fillStyle = '#1D2147'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, (i * 10473) % 991 / 991 * H, i % 5 ? 1 : 1.700, 'rgba(255,255,255,.6)'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = 'rgba(165,155,255,.8)'; g.lineWidth = 2; g.stroke(); lab.earth(g, x, y, u, S);
        if (lab.on('tw')) { const a = -S, q = [x + Math.cos(a) * u, y + Math.sin(a) * u]; pen.line(g, q[0], q[1], x + Math.cos(a) * u * 6.600, y + Math.sin(a) * u * 6.600, 'rgba(255,200,61,.55)', 2, [4, 6]); pen.dot(g, q[0], q[1], 5, '#FFC83D', '#fff'); pen.text(g, '臺灣', q[0] + Math.cos(a) * 24, q[1] + Math.sin(a) * 18, { align: 'center', size: 13, w: 800, color: '#FFC83D', halo: 'rgba(29,33,71,.9)' }); }
        const p = [x + Math.cos(-M) * r, y + Math.sin(-M) * r]; g.save(); g.translate(...p); g.rotate(-M); g.fillStyle = '#9CCBF2'; g.fillRect(-4, -19, 8, 11); g.fillRect(-4, 8, 8, 11); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-7, -8, 14, 16, 3); g.fill(); g.restore();
      },
      readouts: () => lab.p.mode === 'far' ? [['離地心', lab.p.r + ' R', C.brand, 'rR'], ['受到的重力', (lab.W() % 1 ? lab.W().toFixed(1) : lab.W()) + ' N', RED, 'WR']] : lab.p.mode === 'sat' ? [['軌道半徑', lab.p.o.toFixed(1) + ' R', C.brand, 'oR'], ['繞一圈', lab.T().toFixed(1) + ' 小時', C.blue, 'TR'], ['速率', lab.vs().toFixed(1) + ' km/s', RED, 'vR']] : [],
      describe: () => lab.p.mode === 'far' ? `離地心 ${lab.p.r} 倍地球半徑，重力 ${lab.W().toFixed(0)} 牛頓。` : lab.p.mode === 'sat' ? `衛星軌道半徑 ${lab.p.o} 倍地球半徑，繞一圈 ${lab.T().toFixed(1)} 小時。` : '從高山頂水平發射的大砲。',
    });
    return lab;
  };
})();
;
/* js/t2/ch3.js */
/*
 * 普通版（學測程度）第 3 章：四關的關卡設定、逐步教學、例題、學測題。
 * id 是「簡單版 id + 2」。欄位和 lessons.js、teach/ 相同；題目直接寫在 bank 的 q 裡（src 是出處）。
 * 內容範圍依老師的學測複習講義，並對照 108 課綱；摩擦係數、向心力公式、動量等選修內容留給困難版。
 */
(function () {
  const near = (a, b, e) => Math.abs(a - b) < e, Q = (src, back, hint, q, opts, exp, more) => Object.assign({ src, back, hint, q: { type: opts.filter(o => o[1] === 1).length > 1 ? 'multi' : 'single', q: `${q}（${src}）`, opts: opts.map((o, i) => ({ t: `(${'ABCDE'[i]}) ${o[0]}`, c: o[1], why: o[2] })), exp } }, more);
  WL.lessons2 = (WL.lessons2 || []).concat([
    {
      id: 'graph2', base: 'graph', tier: 2, ch: 3, lab: 'move2', chapter: '3-1 物體運動的描述', title: '追得上嗎', question: '警車比較快，就一定追得上匪車嗎？', goal: '會讀 x–t 圖，並用等加速度公式算出位置和時間。', origin: 'node-N03', top: [3, 5, 8],
      predict: { story: '匪車在前面 250 公尺，從靜止加速。警車用每秒 40 公尺追過去，匪車最快也只能開到每秒 40 公尺。', q: '警車追得到嗎？', setup: { mode: 'chase', t: 0 }, see: ['gap', 'hold'], opts: ['追得到，警車一開始就很快', '追不到，會差一段距離', '要看是誰開車'], truth: 1, reveal: '最近的時候還差 50 公尺，之後兩台一樣快，永遠追不到。' },
      op: { text: '這次匪車的車子比較爛。調整它的加速度，讓警車「剛好」追到。', setup: { mode: 'chase', ta: 5, t: 0 }, controls: ['ta', 'go'], test: l => near(l.low(), 0, .5) && l.p.t >= 40 / l.p.ta - .1, prog: l => `最近的時候相距 ${Math.max(0, l.low()).toFixed(0)} 公尺`, hint: '兩台車一樣快的那一刻最近。匪車花 40/a 秒加速到 40 m/s，這段時間警車要多跑 250 公尺。', done: '加速度 3.2 m/s²：12.5 秒後兩台一樣快，警車跑 500 m，匪車跑 250 m，剛好追到。' },
      bank: [
        Q('93 推甄', 'avg', '先問：起點和終點差多少？再看速度變了多少。', '溜溜球以每秒 1 公尺的速率擲出，2 秒後以相同速率、相反方向回到手中，手的位置沒有變。這段過程的平均速度與平均加速度的大小各是多少（單位 m/s、m/s²）？', [['0，0', 0, '速度從 +1 變成 −1，有改變，加速度就不是 0。'], ['0，1', 1], ['0.5，1', 0, '回到原點，位移是 0，平均速度就是 0。'], ['1，0', 0, '1 是平均速率。平均速度要看位移。']], '位移是 0，所以平均速度是 0。速度從 +1 變成 −1，改變了 2，花 2 秒，平均加速度的大小是 1 m/s²。'),
        Q('97 學測', 'fall', '不計空氣阻力時，輕重會不會影響下落的快慢？', '體積相同的實心鐵球與鋁球，從等高處由靜止自由落下。落下時間都是 $t$ 時（還沒到地面），忽略空氣阻力，下列哪些正確？（應選三項）', [['兩球所受的重力相同', 0, '鐵球質量比較大，受到的重力也比較大。'], ['兩球下落的距離相同', 1], ['兩球有相同的速度', 1], ['兩球有相同的加速度', 1], ['兩球有相同的質量', 0, '體積相同，但是鐵的密度比較大。']], '自由落體的加速度都是 $g$，和質量無關。加速度一樣、時間一樣，速度和距離就一樣。'),
        Q('99 學測', 'up', '上升和下降各花多久？用 $h=\\frac{1}{2}gt^2$，記得把公分換成公尺。', '鯉魚垂直躍出水面，質心離水面最高約 20 公分。只考慮重力，下列哪些正確？（應選二項）', [['從躍出到落回水面，一共約 0.4 秒', 1], ['離水面越高，所受重力越大', 0, '在這麼小的高度範圍裡，重力可以當作不變。'], ['離水面越高，動能越大', 0, '越高越慢，動能越小。'], ['在最高點速率最大', 0, '最高點是速率最小的地方。'], ['在最高點速率為零', 1]], '從最高點落下 0.2 m：$0.2=\\frac{1}{2}\\times10\\times t^2$，$t=0.2$ 秒。上升也是 0.2 秒，共 0.4 秒。'),
        Q('95 學測', 'v2', '往上跳到最高點時速度是 0，用沒有時間的那個公式。', '袋鼠垂直跳起的高度是 2.5 公尺，跳蚤是 0.1 公尺。不計空氣阻力，袋鼠離地瞬間的速率約是跳蚤的幾倍？', [['1000', 0, '高度差 25 倍，速率不會差到 1000 倍。'], ['25', 0, '25 是高度的倍數。速率要用 $v^2=2gh$ 來比。'], ['5', 1], ['1', 0, '跳得比較高，離地時一定比較快。']], '$v^2=2gh$，高度是 25 倍，$v^2$ 是 25 倍，所以 $v$ 是 5 倍。', { bonus: true }),
      ],
    },
    {
      id: 'force2', base: 'force', tier: 2, ch: 3, lab: 'force2', chapter: '3-2 牛頓運動定律', title: '電梯裡的體重計', question: '在電梯裡量體重，數字會變嗎？', goal: '會畫出物體受的力，用 F = ma 列式子。', origin: 'node-N04', top: [3, 4, 6],
      predict: { story: '你站在電梯裡的體重計上。電梯開始往上加速。', q: '體重計的數字會？', setup: { mode: 'lift', a: 2 }, opts: ['變大', '不變，因為人沒有變重', '變小'], truth: 0, reveal: '往上加速時數字變大。你受到的重力沒有變，是地板要多用一點力推你。' },
      op: { text: '調整電梯的加速度，讓體重計剛好顯示 650 N。', setup: { mode: 'lift', a: 0 }, controls: ['a'], test: l => l.N() === 650, hint: '重力是 500 N，多出來的 150 N 就是合力。用 F = ma，質量是 50 kg。', done: '合力 650 − 500 = 150 N，$a$ = 150 ÷ 50 = 3 m/s²，向上。' },
      bank: [
        Q('92 推甄', 'const', '等速度的時候，合力是多少？', '水平地面上的箱子受到水平推力 $F$，以 2 公尺/秒等速度向前移動。地面摩擦力以外的阻力不計，下列何者正確？', [['推力變成 2F 時，箱子會以 4 公尺/秒等速度移動', 0, '推力變大後合力不是零，箱子會一直加速。'], ['箱子等速度移動時，推力所做的功是零', 0, '推力和移動方向相同，有做功。是「合力」做的功為零。'], ['推力必須大於摩擦力', 0, '大於的話會越跑越快，不是等速。'], ['推力的大小等於摩擦力', 1], ['推力必須大於箱子的重量', 0, '重量是上下方向的，和水平推力不用比大小。']], '等速度代表合力是零，所以推力和摩擦力一樣大。'),
        Q('97 學測', 'pair2', '互推的兩個力大小一樣。先挑一個人，用速度變化算加速度。', '甲 50 公斤、乙 25 公斤，在冰面上靜止。互推 0.01 秒後，甲的速率是 0.1 公尺/秒，乙是 0.2 公尺/秒，方向相反。忽略摩擦力，下列何者正確？', [['兩人所受平均推力都是 500 牛頓，方向相反', 1], ['兩人所受平均推力都是 250 牛頓，方向相反', 0, '甲的加速度是 0.1 ÷ 0.01 = 10 m/s²，再乘上 50 公斤。'], ['甲受 500 牛頓，乙受 250 牛頓，方向相反', 0, '互推是作用力和反作用力，大小一定相同。'], ['甲受 250 牛頓，乙受 500 牛頓，方向相反', 0, '互推是作用力和反作用力，大小一定相同。']], '甲：$a=0.1\\div0.01=10$，$F=50\\times10=500$ N。乙：$a=20$，$F=25\\times20=500$ N，一樣大。'),
        Q('89 推甄', 'pair2', '力一樣大的時候，誰的加速度比較大？', '小摩托車和迎面而來的大卡車正面相撞，摩托車全毀。只考慮大小，下列何者正確？', [['摩托車受的力較小，加速度也較小', 0, '互撞的兩個力是作用力和反作用力，一樣大。'], ['摩托車受的力較大，加速度也較大', 0, '互撞的兩個力一樣大，差別在質量。'], ['兩車受力相同，加速度也相同', 0, '力相同，但是質量不同，加速度就不同。'], ['兩車受力相同，但摩托車的加速度較小', 0, '$a=F/m$，質量小的加速度比較大。'], ['兩車受力相同，但摩托車的加速度較大', 1]], '力一樣大，摩托車質量小，加速度就大，所以損壞嚴重。'),
        Q('95 學測', 'pair', '作用力和反作用力是「A 對 B」和「B 對 A」。', '甲、乙兩物體掛在等臂天平兩端，保持靜止。$W$ 是物體所受的重力，$N$ 是天平對物體向上的拉力，$G$ 是物體對地球的萬有引力。下列哪一對互為作用力與反作用力？', [['$W_甲$ 與 $W_乙$', 0, '這是地球對兩個不同物體的力。'], ['$N_甲$ 與 $W_甲$', 0, '這兩個力都作用在甲身上，是互相平衡，不是反作用力。'], ['$N_甲$ 與 $N_乙$', 0, '這是天平對兩個不同物體的力。'], ['$G_甲$ 與 $W_甲$', 1]], '$W_甲$ 是地球拉甲，$G_甲$ 是甲拉地球，剛好是同一對。', { bonus: true }),
      ],
    },
    {
      id: 'spring2', base: 'spring', tier: 2, ch: 3, lab: 'fric2', chapter: '3-2 彈力與摩擦力', title: '用拉的還是用推的', question: '行李箱很重，斜著拉和斜著推，哪個省力？', goal: '會讀彈簧和摩擦力的圖，並把摩擦力放進 F = ma。', origin: 'node-N05', top: [2, 5, 7],
      predict: { story: '同一個行李箱，用一樣大的力。一次斜向上拉，一次斜向下推。', q: '哪一種摩擦力比較小？', setup: { mode: 'tilt' }, opts: ['斜向上拉', '斜向下推', '一樣大'], truth: 0, reveal: '斜向上拉會把箱子提起來一點，壓得比較鬆，摩擦力就比較小。' },
      op: { text: '木箱 5 kg，動摩擦力 12 N。讓它用剛好 3 m/s² 加速。', setup: { mode: 'ff', pull: 0 }, controls: ['pull'], test: l => l.p.pull === 27 && l.moving(), hint: '需要的合力是 5 × 3。拉力還要多出來抵消摩擦力。', done: '合力 15 N，加上抵消摩擦力的 12 N，拉力要 27 N。' },
      bank: [
        Q('96 學測', 'read', '先找出圖上「還沒動」和「動了以後」是哪一段。', '靜止在水平面上的物體，受到由小而大的水平作用力，摩擦力和作用力的關係如圖。下列哪些正確？（應選三項）', [['物體受力後立即開始運動', 0, 'O 到 P 這一段，摩擦力一直等於作用力，物體沒有動。'], ['作用力從 O 到 P 時，物體維持靜止', 1], ['在 P 點時，物體所受摩擦力最大', 1], ['在 P 點時，物體的加速度最大', 0, 'P 點剛要動，合力還是零。'], ['作用力從 Q 到 R 時，加速度越來越大', 1]], 'O 到 P 是靜摩擦，P 是最大靜摩擦。Q 到 R 摩擦力固定，作用力一直變大，合力和加速度就越來越大。'),
        Q('91 推甄', 'tilt', '拉的時候，箱子對地面壓得比較緊還是比較鬆？', '在水平地面上，用斜向上拉或斜向下推的方式，讓行李箱等速度移動。拉力、推力和水平面的夾角都是 30°，摩擦力分別是 $f_拉$ 和 $f_推$，下列何者正確？', [['$f_拉<f_推$，斜向上拉比較省力', 1], ['$f_拉<f_推$，斜向上拉比較費力', 0, '摩擦力比較小，要出的力也比較小。'], ['$f_拉>f_推$，斜向上拉比較費力', 0, '往上拉會提起箱子，壓得比較鬆，摩擦力比較小。'], ['$f_拉>f_推$，斜向上拉比較省力', 0, '往上拉會提起箱子，壓得比較鬆，摩擦力比較小。']], '往上拉的分力把箱子提起一點，地面撐的力變小，摩擦力就小。'),
        Q('94 學測', 'why', '哪一種情況，我們希望它滑得順？', '在正常狀況下，下列何者的摩擦力越小越好？', [['走路時，鞋底與地面之間', 0, '摩擦力太小會滑倒，沒辦法往前走。'], ['滑雪時，滑雪板與雪地之間', 1], ['使用工具時，手與把手之間', 0, '太滑會握不住。'], ['腳踏車煞車時，煞車板與輪子之間', 0, '太滑就煞不住。']], '滑雪要滑得順，摩擦力越小越好。其他三個都要靠摩擦力。'),
        Q('90 推甄', 'fx', '伸得越長，彈簧往回拉的力怎麼變？往哪個方向？', '鉛直懸掛的彈簧下端繫一物體，上下振盪。物體從中點往最低點運動時，彈簧對物體的作用力如何？', [['越來越大，方向向上', 1], ['越來越小，方向向上', 0, '越往下，彈簧伸得越長，力越大。'], ['沒有增減，方向向上', 0, '彈力和伸長量成正比，伸長量一直在變。'], ['越來越大，方向向下', 0, '彈簧被拉長了，會往回拉，也就是向上。'], ['越來越小，方向向下', 0, '彈簧被拉長了，會往上拉，而且越拉越用力。']], '越往下伸得越長，$F=kx$ 越大，方向指向原來的長度，也就是向上。', { bonus: true }),
      ],
    },
    {
      id: 'orbit2', base: 'orbit', tier: 2, ch: 3, lab: 'grav2', chapter: '3-3 天體運動', title: '為什麼不會掉下來', question: '人造衛星沒有引擎在推，怎麼不會掉下來？', goal: '會用萬有引力定律比較重力，並說明衛星的軌道。', origin: 'node-N08', top: [2, 4, 7],
      predict: { story: '人造衛星在天上繞著地球轉，引擎沒有開。', q: '它為什麼不會掉下來？', setup: { mode: 'sat', o: 3 }, opts: ['那裡沒有重力', '它其實一直在往下掉', '空氣把它托住了'], truth: 1, reveal: '它一直在往下掉，只是同時往前跑得夠快，地面也一直彎下去，所以永遠碰不到地面。' },
      op: { text: 'GPS 衛星繞地球一圈大約 12 小時。把軌道半徑調到對的地方。', setup: { mode: 'sat', o: 6.6 }, controls: ['o'], test: l => near(l.T(), 12, .25), prog: l => `現在繞一圈 ${l.T().toFixed(1)} 小時`, hint: '同步衛星 24 小時，在 6.6R。時間要變一半，軌道要變小還是變大？', done: '大約 4.2R。$T^2$ 變成 1/4，$r^3$ 也變成 1/4，$r$ 約是 0.63 倍。' },
      bank: [
        Q('100 學測', 'g', '從 $mg=\\frac{GMm}{R^2}$ 開始，把 $M$ 留在一邊。', '想從萬有引力常數 $G$、地球表面的重力加速度 $g$、地球半徑 $R$ 估算地球的質量 $M$，正確的算式是？', [['$M=\\frac{gR^2}{G}$', 1], ['$M=\\frac{GR^2}{g}$', 0, '$G$ 和 $g$ 放反了。從 $g=\\frac{GM}{R^2}$ 移項看看。'], ['$M=\\frac{Gg}{R^2}$', 0, '$R^2$ 原本在分母，移過去要用乘的。'], ['$M=\\frac{R^2}{gG}$', 0, '$g$ 要留在分子。$g$ 越大，代表地球質量越大。'], ['$M=gGR^2$', 0, '$G$ 原本是用乘的，移過去要用除的。']], '$g=\\frac{GM}{R^2}$，兩邊同乘 $R^2$ 再除以 $G$，就是 $M=\\frac{gR^2}{G}$。'),
        Q('111 學測', 'planet', '$g$ 和質量成正比，和半徑的平方成反比。', '地球與火星的平均半徑比約為 1.86，質量比約為 9.3。同一物體在火星表面所受重力，約為在地球表面的幾倍？', [['0.10', 0, '這只算了質量，還要考慮火星比較小。'], ['0.37', 1], ['0.72', 0, '半徑要平方：$1.86^2$ 約是 3.46。'], ['0.93', 0, '先算 $\\frac{1}{9.3}$，再乘 $1.86^2$。'], ['1.86', 0, '1.86 是半徑的比值，還沒有用到質量。']], '$\\frac{1}{9.3}\\times1.86^2\\approx0.37$。質量小讓重力變小，半徑小讓重力變大一點。'),
        Q('99 學測', 'gun', '衛星轉彎靠的是誰給的力？力往哪裡，加速度就往哪裡。', '福衛三號在離地面約 800 公里的圓軌道上等速率繞地球。下列哪些正確？（應選二項）', [['萬有引力讓衛星繞著地球轉', 1], ['加速度沿軌道切線，和速度同方向', 0, '速率沒有變快，加速度就不在速度的方向上。'], ['加速度沿軌道切線，和速度反方向', 0, '速率沒有變慢，加速度就不在速度的反方向上。'], ['加速度指向地心', 1], ['加速度指離地心', 0, '重力往地心拉，加速度就指向地心。']], '衛星只受到重力，重力指向地心，加速度也指向地心，所以方向一直改變、速率不變。'),
        Q('94 學測', 'high', '衛星沒有開引擎也能一直繞，靠的是什麼？', '福衛二號是低軌道衛星，每天繞地球十多圈。下列敘述何者「錯誤」？', [['它繞地球轉得比地球自轉快', 0, '這是對的：一天繞十多圈，地球一天只轉一圈。'], ['它利用太陽能繞地球運行，與地心引力無關', 1], ['軌道比較低，可能受到空氣阻力', 0, '這是對的：低軌道還有很稀薄的空氣。'], ['運行多年後，軌道可能越來越接近地面', 0, '這是對的：空氣阻力會讓軌道慢慢變低。']], '衛星靠地球的引力才能繞著轉。太陽能只是給儀器用電。', { bonus: true }),
      ],
    },
  ]);

  Object.assign(WL.teach = WL.teach || {}, {
    // ───────── 運動 ─────────
    graph2: { steps: [
      { sec: '路徑長和位移', t: '走過去又走回來', say: '水宮鳥往右走 8 公尺，再往回走 4 公尺。橘線是走過的路，紫色箭頭從起點直接指到終點。', set: { mode: 'trip', t: 0 }, see: ['path', 'disp', 'tR'], ctl: ['go'], wait: { text: '看牠走完，比較橘線和紫色箭頭。', test: l => l.over() },
        ask: { q: '走完時，兩個各是多少？', opts: [['走過的路 12 公尺，位移 4 公尺'], ['兩個都是 12 公尺', '紫色箭頭只看起點和終點，停在 4 公尺的地方。'], ['兩個都是 4 公尺', '橘線要把走回來的那段也加進去：8 + 4。']], ans: 0 }, got: '走過的路叫路徑長，不管方向。位移只看起點和終點，而且有方向。', note: '路徑長是走過的全部；位移是起點指到終點，有方向。' },
      { key: 'avg', t: '兩種「平均」', say: '同一趟路，一共花了 8 秒。路徑長 12 公尺，位移 4 公尺。', keep: true, set: { mode: 'trip', t: 8 }, see: ['path', 'disp'], ctl: [],
        build: [{ q: '平均速率用路徑長算，是多少？', opts: [['12 ÷ 8 = 1.5 m/s'], ['4 ÷ 8 = 0.5 m/s', '4 公尺是位移，那是平均速度。']], ans: 0, add: '平均速率 = $12\\div8=1.5$ m/s' }, { q: '平均速度用位移算，是多少？', opts: [['1.5 m/s', '1.5 是平均速率。這次要用位移 4 公尺。'], ['0.5 m/s，向右']], ans: 1, add: '平均速度 = $4\\div8=0.5$ m/s，向右' }, { q: '如果牠走回起點才停，平均速度是？', opts: [['0'], ['和平均速率一樣', '回到起點，位移是多少？']], ans: 0, add: '回到起點：位移 0，平均速度 0' }], got: '有來回的時候，這兩個就會不一樣。學測很愛考這裡。', note: '平均速率 = 路徑長 ÷ 時間；平均速度 = 位移 ÷ 時間。' },
      { key: 'xt', sec: '看懂兩種圖', t: '位置和時間的圖', say: '把剛才的路立起來，當作圖的直軸。虛線兩端一樣高：直的是牠的「位置」，橫的是過了幾秒。', set: { mode: 'trip', t: 0 }, see: ['xt', 'sl'], ctl: ['go'], wait: { text: '看牠走完，注意線的斜度。', test: l => l.over() },
        ask: { q: '線往右下斜的那一段，水宮鳥在做什麼？', opts: [['往回走'], ['走下坡', '直的是位置，不是高度。位置變小代表什麼？'], ['減速', '那段是直線，每秒走的距離一樣。']], ans: 0 }, got: '線越陡走得越快。往上斜是向右，往下斜是向左，平的就是停著。所以斜率就是速度。', note: 'x–t 圖的斜率 = 速度，往下斜代表往回走。' },
      { sec: '等加速度的公式', t: '面積切成兩塊', say: '換成 v–t 圖。一台車原本每秒 4 公尺，每秒再快 2 公尺，跑 3 秒。圖線下的面積是位移，把它切成長方形和三角形。', set: { mode: 'area', v0: 4, a: 2, t: 3 }, see: ['sq', 'tri', 'dv'], ctl: [],
        build: [{ q: '第 3 秒的速度是？', opts: [['4 + 2 × 3 = 10 m/s'], ['2 × 3 = 6 m/s', '6 是「多出來」的，別忘了原本就有 4。']], ans: 0, add: '$v=v_0+at$' }, { q: '藍色長方形的面積是？', opts: [['4 × 3 = 12'], ['10 × 3 = 30', '長方形的高是一開始的速度 4。']], ans: 0, add: '長方形：$v_0t=12$' }, { q: '橘色三角形的面積是？', opts: [['6 × 3 = 18', '三角形要除以 2。'], ['6 × 3 ÷ 2 = 9']], ans: 1, add: '三角形：$\\frac{1}{2}(at)t=9$' }], after: ['sqV', 'triV', 'dR'], got: '加起來 12 + 9 = 21 公尺。長方形是原本的速度走的，三角形是加速多走的。', note: '末速：$v=v_0+at$' },
      { key: 'x', t: '寫成公式', say: '長方形是 $v_0t$，三角形的高是 $at$、底是 $t$。', keep: true, set: { mode: 'area', v0: 4, a: 2, t: 3 }, see: ['sq', 'tri', 'sqV', 'triV'], ctl: [],
        ask: { q: '位移的公式是哪一個？', opts: [['$x=v_0t+at^2$', '三角形的面積要乘 $\\frac{1}{2}$。'], ['$x=v_0t+\\frac{1}{2}at^2$'], ['$x=\\frac{1}{2}at^2$', '這樣少了長方形，只有從靜止開始才對。']], ans: 1 }, got: '不用硬背，忘記時就畫一個長方形加一個三角形。', note: '位移：$x=v_0t+\\frac{1}{2}at^2$' },
      { key: 'v2', t: '題目沒給時間', say: '一台車用 20 m/s 前進，煞車時每秒慢 4 m/s。它要多長的距離才停得下來？題目沒有問時間。', set: { mode: 'area', v0: 20, a: -4, t: 5 }, see: ['under'], ctl: [],
        build: [{ q: '先自己算：多久會停？', opts: [['20 ÷ 4 = 5 秒'], ['20 × 4 = 80 秒', '每秒慢 4，20 裡面有幾個 4？']], ans: 0, add: '$t=\\frac{20}{4}=5$ 秒' }, { q: '這段時間的平均速度是？', opts: [['20 m/s', '一開始 20，最後 0，平均在中間。'], ['(20 + 0) ÷ 2 = 10 m/s']], ans: 1, add: '平均速度 $=\\frac{20+0}{2}=10$ m/s' }, { q: '煞車距離是？', opts: [['10 × 5 = 50 m'], ['20 × 5 = 100 m', '車子一直變慢，要用平均速度。']], ans: 0, add: '$x=10\\times5=50$ m' }, { q: '有個公式可以跳過時間：$v^2=v_0^2+2ax$。代進去對不對？', opts: [['$0=400+2\\times(-4)\\times50$，兩邊相等'], ['$0=400+2\\times4\\times50$，不相等', '車子在變慢，加速度要用 −4。']], ans: 0, add: '$v^2=v_0^2+2ax$' }], got: '沒有給時間、也沒有問時間，就用這一個。', note: '沒有時間時：$v^2=v_0^2+2ax$' },
      { sec: '自由落體', t: '放手讓球掉下來', say: '從 45 公尺高放手。只受到重力時，加速度是 g，約 10 m/s²。每過 1 秒就留下一個影子。', set: { mode: 'fall', vu: 0, t: 0 }, see: ['sec', 'hR'], ctl: ['t'],
        rec: { id: 'f1', cols: ['時間', '落下的距離', '速率'], rows: [1, 2, 3].map(n => ({ name: `把時間拉到 ${n} 秒`, test: l => near(l.p.t, n, .04), vals: l => [n + ' 秒', 5 * n * n + ' m', 10 * n + ' m/s'], def: [n + ' 秒', 5 * n * n + ' m', 10 * n + ' m/s'] })) }, got: '速率每秒多 10，但距離不是一樣多地增加。' },
      { key: 'fall', t: '找出規律', say: '看表格的距離：5、20、45。', keep: true, set: { mode: 'fall', vu: 0, t: 3 }, see: ['sec', 'seg'], ctl: [], tab: 'f1',
        ask: { q: '時間變 3 倍，落下的距離變幾倍？', opts: [['3 倍', '從 5 公尺變成 45 公尺，是幾倍？'], ['9 倍'], ['6 倍', '從 5 公尺變成 45 公尺，是幾倍？']], ans: 1 }, got: '和時間的平方成正比，因為 $h=\\frac{1}{2}gt^2$。而且式子裡沒有質量，所以沒有空氣時，輕的重的一起落地。', note: '自由落體：$h=\\frac{1}{2}gt^2$，和質量無關。' },
      { key: 'up', t: '往上丟', say: '用 20 m/s 往上丟。右邊的圖向上是正。綠色箭頭是加速度。', set: { mode: 'fall', vu: 20, t: 0 }, see: ['vel', 'acc', 'vt', 'tR', 'hR'], ctl: ['go', 't'], wait: { text: '看球上去再下來。', test: l => l.over() },
        ask: { q: '下面哪一個是對的？', opts: [['上去 2 秒、下來 2 秒，加速度一直向下'], ['上去時加速度向上，下來時向下', '看綠色箭頭，有沒有換過方向？'], ['最高點的加速度是 0', '看最高點的綠色箭頭還在不在。']], ans: 0 }, got: '整趟只有一個加速度，所以右邊是一條直線。回到手上時，速率和丟出去時一樣是 20 m/s。', note: '鉛直上拋：上升和下降的時間相同，全程加速度都是 g 向下。' },
    ], ex: { title: '警車追匪車', q: '警車以 40 m/s 追捕匪車。相距 250 m 時，匪車從靜止以 4 m/s² 加速逃逸，最高速率也是 40 m/s。兩車最近時相距多少？（改寫自 95 學測）', result: '最近時還差 50 公尺。之後兩台一樣快，所以追不到。', set: { mode: 'chase', ta: 4, t: 0 }, see: ['gap', 'tR'], after: ['gap', 'tR', 'vR', 'gR'], lines: [
      { q: '什麼時候兩車最近？', opts: [['兩車一樣快的時候'], ['一開始的時候', '警車比較快的時候，距離會一直縮短。']], ans: 0, add: '兩車速率相同時最近' },
      { q: '匪車要多久才加速到 40 m/s？', opts: [['40 × 4 = 160 秒', '每秒多 4，要幾秒才會到 40？'], ['40 ÷ 4 = 10 秒']], ans: 1, add: '$t=40\\div4=10$ 秒' },
      { q: '這 10 秒，匪車跑了多遠？', opts: [['$\\frac{1}{2}\\times4\\times10^2=200$ m'], ['$40\\times10=400$ m', '匪車從靜止開始加速，不是一直用 40 跑。']], ans: 0, add: '匪車：200 m' },
      { q: '警車跑了多遠？', opts: [['$40\\times10=400$ m'], ['200 m', '警車是等速，直接乘。']], ans: 0, add: '警車：400 m' },
      { q: '所以最近時相距？', opts: [['250 + 200 − 400 = 50 m'], ['400 − 200 = 200 m', '一開始匪車就在前面 250 公尺。']], ans: 0, add: '$250+200-400=50$ m' }] } },

    // ───────── 力 ─────────
    force2: { steps: [
      { sec: '電梯裡的體重', t: '電梯不動的時候', say: '水宮鳥背了書包，一共 50 公斤，站在體重計上。地球用 500 N 往下拉牠。', set: { mode: 'lift', a: 0 }, see: [], ctl: [],
        ask: { q: '電梯靜止。體重計要用多大的力往上撐？', opts: [['500 N'], ['比 500 N 大', '往上的力比較大，牠就會往上加速。'], ['0，因為沒有動', '沒有人撐著，牠就會掉下去。']], ans: 0 }, after: ['N', 'NR'], got: '往上撐的力叫正向力。體重計顯示的就是這個力，不是重力。', note: '體重計顯示的是正向力，不是重力。' },
      { t: '電梯加速', say: '改變電梯的加速度。向上是正，向下是負。', set: { mode: 'lift', a: 0 }, see: ['N', 'aR', 'NR'], ctl: ['a'],
        rec: { id: 'l1', cols: ['加速度', '體重計'], rows: [2, 0, -2].map(a => ({ name: `把加速度調到 ${String(a).replace('-', '−')}`, test: l => l.p.a === a, vals: l => [String(a).replace('-', '−') + ' m/s²', l.N() + ' N'], def: [String(a).replace('-', '−') + ' m/s²', 500 + 50 * a + ' N'] })) }, got: '重力一直是 500 N，變的是體重計往上撐的力。' },
      { key: 'eq', t: '列出式子', say: '用往上加速 2 m/s² 那一次。畫面上有兩個力：往上的正向力 N，往下的重力 500 N。', set: { mode: 'lift', a: 2 }, see: ['N'], ctl: [], tab: 'l1',
        build: [{ q: '合力是哪一個？（向上為正）', opts: [['$N+500$', '兩個力方向相反，要相減。'], ['$N-500$']], ans: 1, add: '合力 = $N-mg$' }, { q: '合力等於質量乘加速度，所以？', opts: [['$N-500=50\\times2$'], ['$N=50\\times2$', '左邊要放合力，不是只有 N。']], ans: 0, add: '$N-mg=ma$' }, { q: '$N$ 是多少？', opts: [['600 N'], ['400 N', '100 移項過去要用加的。']], ans: 0, add: '$N=m(g+a)=600$ N' }], got: '做力的題目都是這三步：畫出所有的力、寫出合力、等於 ma。', note: '列式三步驟：畫力 → 寫合力 → 等於 $ma$。' },
      { key: 'const', t: '等速往上', say: '按下「讓電梯等速往上」。', set: { mode: 'lift', a: 0, up: false }, see: ['N', 'NR'], ctl: ['up'], wait: { text: '打開開關，看體重計。', test: l => l.p.up },
        ask: { q: '電梯等速往上時，體重計顯示？', opts: [['大於 500 N，因為在往上', '往上走，但是有沒有越來越快？'], ['500 N'], ['小於 500 N', '看體重計上的數字。']], ans: 1 }, got: '速度不是 0，但加速度是 0，合力就是 0。要看的是加速度，不是往哪裡動。', note: '等速度時合力是零，不管往哪個方向走。' },
      { key: 'free', t: '纜線斷了', say: '把加速度調到 −10，也就是整個電梯自由落下。', set: { mode: 'lift', a: 0 }, see: ['N', 'NR'], ctl: ['a'], wait: { text: '把加速度調到 −10。', test: l => l.p.a === -10 },
        ask: { q: '體重計變成 0。水宮鳥受到的重力是？', opts: [['也變成 0', '看紅色箭頭，還在不在？'], ['還是 500 N']], ans: 1 }, got: '這叫失重。重力還在，只是地板和牠一起往下掉，沒有東西在撐牠。太空站裡也是這樣。', note: '失重：正向力是零，重力還在。' },
      { key: 'pair', sec: '作用力和反作用力', t: '找出同一對', say: '蘋果放在桌上。畫面標出四個力，① 和 ② 都作用在蘋果上。', set: { mode: 'pair' }, see: ['W', 'N', 'P', 'R'], ctl: [],
        ask: { q: '② 桌子撐蘋果，它的反作用力是？', opts: [['① 地球拉蘋果', '① 和 ② 都作用在蘋果上，是互相平衡，不是一對。'], ['③ 蘋果壓桌子'], ['④ 蘋果拉地球', '② 是桌子和蘋果之間的力，和地球沒有關係。']], ans: 1 }, got: '把句子倒過來就對了：「桌子撐蘋果」倒過來是「蘋果壓桌子」。同樣的，① 的反作用力是 ④。', note: '反作用力：把「A 對 B」倒過來變「B 對 A」。同一個物體上的兩個力不會是一對。' },
      { key: 'pair2', t: '力一樣大，為什麼結果不一樣？', say: '蘋果拉地球的力，和地球拉蘋果的力一樣大。', keep: true, set: { mode: 'pair' }, see: ['W', 'R'], ctl: [],
        ask: { q: '那為什麼只看到蘋果掉下來？', opts: [['地球受的力比較小', '第三定律說這兩個力一樣大。'], ['地球質量太大，加速度小到看不出來'], ['地球不會受力', '④ 就是蘋果拉地球的力。']], ans: 1 }, got: '力一樣大，$a=F/m$，質量越大加速度越小。機車撞卡車也是同樣的道理。', note: '互相作用的力一樣大，質量小的加速度大。' },
      { key: 'drag', sec: '有空氣阻力', t: '越掉越快嗎？', say: '跳傘的人往下掉。藍色是空氣阻力，速度越快，阻力越大。灰線是沒有空氣的情況。', set: { mode: 'sky', M: 60 }, see: ['D', 'vt', 'free', 'vR'], ctl: ['go'], wait: { text: '看到線變平為止。', test: l => l.steady() },
        ask: { q: '線變平的時候，兩個力的關係是？', opts: [['阻力和重力一樣大'], ['阻力比重力大', '那樣會越來越慢，線會往下彎。'], ['沒有力了', '看左邊，兩個箭頭都還在。']], ans: 0 }, got: '合力是零，就用等速往下掉。這個速率叫終端速率。', note: '終端速率：阻力等於重力，之後等速落下。' },
      { t: '換比較重的人', say: '換成 100 公斤的人，看看終端速率。', set: { mode: 'sky', M: 60 }, see: ['D', 'vt', 'vR'], ctl: ['M', 'go'], wait: { text: '換成 100 kg，等線變平。', test: l => l.p.M === 100 && l.steady() },
        ask: { q: '比較重的人，終端速率？', opts: [['比較大'], ['一樣，因為下落和質量無關', '那是沒有空氣的時候。現在有阻力。'], ['比較小', '剛才 60 公斤是 50 m/s，現在呢？']], ans: 0 }, got: '重力比較大，要掉得更快，阻力才追得上重力。', note: '有空氣阻力時，比較重的終端速率比較大。' },
    ], ex: { title: '飛機起飛的阻力', q: '飛機質量 $10^4$ 公斤，自靜止以 $4\\times10^4$ 牛頓的固定推進力作等加速度運動，第 5 秒末的速率是 10 公尺/秒。這 5 秒所受的平均阻力是多少牛頓？（99 學測）', result: '平均阻力是 $2\\times10^4$ 牛頓。', set: { mode: 'pair' }, see: [], after: [], lines: [
      { q: '先從運動求加速度：', opts: [['10 ÷ 5 = 2 m/s²'], ['10 × 5 = 50 m/s²', '加速度是「每秒」快多少，要用除的。']], ans: 0, add: '$a=10\\div5=2$ m/s²' },
      { q: '需要的合力是？', opts: [['$10^4\\times2=2\\times10^4$ N'], ['$4\\times10^4$ N', '這是推進力，還沒有減掉阻力。']], ans: 0, add: '合力 = $ma=2\\times10^4$ N' },
      { q: '推進力往前、阻力往後，合力怎麼寫？', opts: [['推進力 + 阻力', '方向相反，要相減。'], ['推進力 − 阻力']], ans: 1, add: '$4\\times10^4-f=2\\times10^4$' },
      { q: '所以阻力是？', opts: [['$2\\times10^4$ N'], ['$6\\times10^4$ N', '阻力不可能比推進力大，不然飛機不會往前加速。']], ans: 0, add: '$f=2\\times10^4$ N' }] } },

    // ───────── 彈簧與摩擦 ─────────
    spring2: { steps: [
      { sec: '彈簧的圖', t: '全長和伸長量', say: '兩條彈簧不掛東西時都是 10 公分長。', set: { mode: 'fx', F: 0 }, see: ['len', 'FR'], ctl: ['F'], wait: { text: '兩條都掛上 4 N。', test: l => l.p.F === 4 },
        ask: { q: '甲現在全長 14 公分，它伸長了多少？', opts: [['14 公分', '14 是全長，要減掉原本的長度。'], ['4 公分'], ['10 公分', '10 是原本的長度。']], ans: 1 }, got: '虎克定律用的是「伸長量」，不是全長。題目給全長的時候，記得先減掉原長。', note: '伸長量 = 全長 − 原長。$F=kx$ 的 $x$ 是伸長量。' },
      { key: 'fx', t: '畫成圖', say: '把掛的重量和伸長量畫在圖上。', set: { mode: 'fx', F: 4 }, see: ['gr', 'x1R', 'x2R'], ctl: ['F'],
        ask: { q: '哪一條彈簧比較硬？', opts: [['甲，線比較陡'], ['乙，伸得比較長', '同樣的力，伸得比較長的是硬還是軟？']], ans: 0 }, got: '同樣的伸長量，甲要用比較大的力。斜率就是力常數 k，越陡越硬。', note: 'F–x 圖的斜率 = 力常數 k，越陡越硬。' },
      { sec: '摩擦力的圖', t: '慢慢加大拉力', say: '木箱 5 公斤。拉力從 0 慢慢加大，圖會跟著畫。', set: { mode: 'ff', pull: 0 }, see: ['gr', 'f', 'pR', 'fR'], ctl: ['pull'], do: { text: '把拉力慢慢加到 25 N 以上。', test: l => l.p.pull >= 25, tip: '往右拖，注意圖上的線在哪裡轉彎。' }, got: '線先往上斜，到 15 N 突然掉到 12 N，之後就平了。' },
      { key: 'read', t: '讀懂這張圖', say: '這張圖是學測的常客。分成斜的和平的兩段來看。', keep: true, set: { mode: 'ff', pull: 25 }, see: ['gr', 'f'], ctl: [],
        build: [{ q: '往上斜的那段，箱子在做什麼？', opts: [['沒有動，靜摩擦力等於拉力'], ['等速滑動', '滑動之後，摩擦力是固定的，線會是平的。']], ans: 0, add: '斜的：靜止，$f$ = 拉力' }, { q: '最高的那一點是？', opts: [['最大靜摩擦力 15 N'], ['動摩擦力', '動摩擦力是後面平的那段。']], ans: 0, add: '最高點：最大靜摩擦力' }, { q: '平的那段呢？', opts: [['沒有摩擦力', '線的高度是 12，不是 0。'], ['在滑動，動摩擦力固定 12 N']], ans: 1, add: '平的：滑動，動摩擦力固定' }], got: '看到這種圖，先找轉彎的地方，左邊沒動，右邊在滑。', note: '摩擦力圖：斜的是沒動，最高點是最大靜摩擦，平的是在滑動。' },
      { key: 'ma', t: '滑動之後的加速度', say: '現在拉力是 22 N，動摩擦力 12 N，木箱 5 公斤。', set: { mode: 'ff', pull: 22 }, see: ['f'], ctl: [],
        build: [{ q: '合力是多少？', opts: [['22 − 12 = 10 N'], ['22 N', '摩擦力往後拉，要減掉。']], ans: 0, add: '合力 = $22-12=10$ N' }, { q: '加速度是？', opts: [['10 × 5 = 50 m/s²', '$F=ma$，求 a 要用除的。'], ['10 ÷ 5 = 2 m/s²']], ans: 1, add: '$a=\\frac{10}{5}=2$ m/s²' }], after: ['aR'], got: '摩擦力也只是其中一個力，照樣畫力、寫合力、等於 ma。', note: '滑動時：拉力 − 動摩擦力 = $ma$。' },
      { key: 'steady', t: '讓它等速', say: '箱子已經在滑了。', set: { mode: 'ff', pull: 22 }, see: ['f', 'pR', 'fR'], ctl: [],
        ask: { q: '想讓它「等速」滑動，拉力要多少？', opts: [['15 N', '15 是剛要推動的時候。已經在滑就不用這麼大。'], ['12 N'], ['0', '不拉的話，摩擦力會讓它慢下來。']], ans: 1 }, got: '等速代表合力是零，拉力剛好抵消動摩擦力。所以東西推動之後，會覺得比較輕鬆。', note: '等速滑動時，拉力 = 動摩擦力。' },
      { key: 'tilt', sec: '斜著出力', t: '拉和推', say: '行李箱重 50 N，都用 20 N 的力，和地面夾 30 度。紫色箭頭是往上提或往下壓的部分。', set: { mode: 'tilt', way: 'pull' }, see: ['part', 'N', 'f'], ctl: ['way'],
        rec: { id: 't1', cols: ['方式', '地面撐的力', '摩擦力'], rows: [['pull', '斜向上拉', 40, 9.6], ['push', '斜向下推', 60, 14.4]].map(q => ({ name: `換成「${q[1]}」`, test: l => l.p.way === q[0], vals: () => [q[1], q[2] + ' N', q[3] + ' N'], def: [q[1], q[2] + ' N', q[3] + ' N'] })) }, got: '往上拉，地面要撐的力變小，摩擦力也跟著變小。', note: '斜向上拉會減輕對地面的壓力，摩擦力變小，比較省力。' },
      { key: 'why', t: '摩擦力是好是壞？', say: '摩擦力和物體壓得多緊有關，也和表面有關，但和接觸面積無關。', keep: true, set: { mode: 'tilt', way: 'pull' }, see: ['f'], ctl: [],
        ask: { q: '下面哪一個是在「減少」摩擦力？', opts: [['輪胎表面做花紋', '花紋是為了排水、抓住地面。'], ['在軸承裡放鋼珠'], ['運動鞋底做得粗粗的', '粗糙是為了不要滑倒。']], ans: 1 }, got: '把滑動變成滾動，摩擦力就小很多。需要抓地的地方要大，需要轉動的地方要小。', note: '摩擦力和壓的力、表面粗糙程度有關，和接觸面積無關。' },
    ], ex: { title: '推箱子', q: '一個 5 公斤的木箱放在水平地面，最大靜摩擦力 15 N，動摩擦力 12 N。小明先用 14 N 推，再改用 20 N 推。兩次的摩擦力和加速度各是多少？', result: '第一次：摩擦力 14 N、加速度 0。第二次：摩擦力 12 N、加速度 1.6 m/s²。', set: { mode: 'ff', pull: 14 }, see: ['pR'], after: ['gr', 'f', 'pR', 'fR'], lines: [
      { q: '用 14 N 推，推得動嗎？', opts: [['推不動，14 比 15 小'], ['推得動，14 比 12 大', '還沒動的時候，要和最大靜摩擦力 15 N 比。']], ans: 0, add: '14 N < 15 N，推不動' },
      { q: '這時摩擦力是？', opts: [['15 N', '15 是上限。沒有動的時候，摩擦力等於推力。'], ['14 N']], ans: 1, add: '$f=14$ N，$a=0$' },
      { q: '改用 20 N，推得動了。摩擦力變成？', opts: [['20 N', '已經在滑動了，摩擦力是固定的動摩擦力。'], ['12 N']], ans: 1, add: '滑動後 $f=12$ N' },
      { q: '加速度是？', opts: [['(20 − 12) ÷ 5 = 1.6 m/s²'], ['20 ÷ 5 = 4 m/s²', '要先減掉摩擦力。']], ans: 0, add: '$a=\\frac{20-12}{5}=1.6$ m/s²' }] } },

    // ───────── 重力與衛星 ─────────
    orbit2: { steps: [
      { sec: '萬有引力', t: '離遠一點', say: '在地面上，水宮鳥和裝備一共重 900 N。地面到地心的距離叫 1R。', set: { mode: 'far', r: 1 }, see: ['dist', 'W', 'rR', 'WR'], ctl: ['r'],
        rec: { id: 'g1', cols: ['離地心', '重力'], rows: [1, 2, 3].map(r => ({ name: `移到離地心 ${r}R`, test: l => l.p.r === r, vals: () => [r + 'R', 900 / r / r + ' N'], def: [r + 'R', 900 / r / r + ' N'] })) }, got: '2 倍遠剩四分之一，3 倍遠剩九分之一。' },
      { key: 'law', t: '寫成公式', say: '和距離的平方成反比，和兩個物體的質量都成正比。', keep: true, set: { mode: 'far', r: 3 }, see: ['dist', 'W'], ctl: [], tab: 'g1',
        ask: { q: '哪一個式子符合？', opts: [['$F=\\frac{GMm}{r}$', '這樣 2 倍遠會剩一半，和表格不一樣。'], ['$F=\\frac{GMm}{r^2}$'], ['$F=GMmr^2$', '這樣越遠力越大。']], ans: 1 }, got: 'G 是萬有引力常數，非常小，所以平常感覺不到兩個人之間的引力。', note: '萬有引力：$F=\\frac{GMm}{r^2}$，r 是到「中心」的距離。' },
      { key: 'high', t: '小心這個陷阱', say: '題目常常說「離地面」多高，但是公式的 r 要從地心量。', set: { mode: 'far', r: 2 }, see: ['dist', 'high'], ctl: [],
        ask: { q: '太空船離「地面」的高度剛好是 R，重力剩下地面的幾倍？', opts: [['1 倍，因為 r = R', '高度是 R，還要加上地面到地心的 R。'], ['四分之一'], ['二分之一', '距離變 2 倍，要平方。']], ans: 1 }, after: ['W', 'WR'], got: '離地心是 R + R = 2R，所以是四分之一。', note: 'r = 地球半徑 + 離地面的高度。' },
      { key: 'g', sec: '重力加速度', t: 'g 是怎麼來的', say: '地面上的重力可以寫成 mg，也可以寫成萬有引力。兩個是同一個力。', set: { mode: 'far', r: 1 }, see: ['W'], ctl: [],
        build: [{ q: '把兩個寫法連起來：', opts: [['$mg=\\frac{GMm}{R^2}$'], ['$mg=\\frac{GMm}{R}$', '距離要平方。']], ans: 0, add: '$mg=\\frac{GMm}{R^2}$' }, { q: '兩邊都有 $m$，可以？', opts: [['約掉，剩下 $g=\\frac{GM}{R^2}$'], ['不能約，每個人的 g 不一樣', '兩邊都乘了 m，可以同時除掉。']], ans: 0, add: '$g=\\frac{GM}{R^2}$' }, { q: '所以鐵球和羽毛的重力加速度？', opts: [['一樣'], ['鐵球比較大', '式子裡已經沒有 m 了。']], ans: 0, add: 'g 和落下的物體無關' }], got: 'g 只看星球的質量 M 和半徑 R。這就是為什麼輕重不同的東西會一起落地。', note: '重力加速度：$g=\\frac{GM}{R^2}$，和落下的物體無關。' },
      { key: 'planet', t: '到別的星球', say: '用比的就好，不用代入 G。', keep: true, set: { mode: 'far', r: 1 }, see: [], ctl: [],
        ask: { q: '某星球質量是地球的 8 倍，半徑是 2 倍。它表面的 g 是地球的幾倍？', opts: [['4 倍', '半徑要平方再除：8 ÷ 2²。'], ['2 倍'], ['16 倍', '半徑在分母，要用除的。']], ans: 1 }, got: '質量 8 倍讓 g 變 8 倍，半徑 2 倍讓 g 變四分之一，8 ÷ 4 = 2。', note: '比較 g：質量比 ÷ 半徑比的平方。' },
      { key: 'gun', sec: '人造衛星', t: '從高山頂發射', say: '牛頓想像在很高的山頂，水平發射一顆砲彈。橘色箭頭是重力。', set: { mode: 'gun', v: .5 }, see: ['Fg'], ctl: ['v', 'go'], do: { text: '加快發射的速率，讓砲彈繞成一圈。', test: l => l.res() === 'circle', tip: '太慢會掉回地面，太快軌道會變長。調到「剛好 10」再發射。' }, got: '它一直在往下掉，但是地面也一直彎下去，所以碰不到。這就是人造衛星。重力只負責讓它轉彎。', note: '衛星一直在往地心掉，只是同時往前跑得夠快。' },
      { key: 'T', t: '軌道越高越慢', say: '調整軌道半徑，看繞一圈要多久。這裡一秒代表三小時。', set: { mode: 'sat', o: 2 }, see: ['oR', 'TR', 'vR'], ctl: ['o'],
        rec: { id: 's1', cols: ['軌道半徑', '繞一圈', '速率'], rows: [2, 4, 6].map(o => ({ name: `調到 ${o}R`, test: l => near(l.p.o, o, .04), vals: l => [o + 'R', l.T().toFixed(1) + ' 小時', l.vs().toFixed(1) + ' km/s'], def: [o + 'R', (24 * (o / 6.6) ** 1.5).toFixed(1) + ' 小時', (7.9 / Math.sqrt(o)).toFixed(1) + ' km/s'] })) }, got: '越高繞得越慢，一圈的時間也越長。這和行星繞太陽的規律一樣，$T^2\\propto r^3$。', note: '繞同一個星球：軌道越大，週期越長、速率越慢，$T^2\\propto r^3$。' },
      { key: 'sync', t: '停在天上的衛星', say: '黃色虛線從臺灣指向太空，跟著地球一天轉一圈。', set: { mode: 'sat', o: 4 }, see: ['tw', 'TR'], ctl: ['o'], do: { text: '調整軌道，讓衛星一直待在黃線旁邊，不會越跑越遠。', test: l => near(l.T(), 24, .6), tip: '地球轉一圈 24 小時，衛星也要一樣。' }, got: '這叫同步衛星，約在 6.6R。從地面看，它好像停在天上不動，所以電視天線不用一直轉。真正的同步衛星在赤道上空。', note: '同步衛星：週期 24 小時，看起來停在赤道上空。' },
    ], ex: { title: '兩顆衛星的重力', q: '同步衛星的週期是 24 小時。另一顆質量相同的衛星，週期是 3 小時，兩個都是圓軌道。它受到的重力約是同步衛星的幾倍？（108 學測）', result: '16 倍。先用週期求半徑，再用半徑求重力。', set: { mode: 'sat', o: 6.6 }, see: ['TR'], after: ['TR', 'oR'], lines: [
      { q: '週期變成幾倍？', opts: [['3 ÷ 24 = $\\frac{1}{8}$'], ['8 倍', '新的衛星比較快繞完，週期比較短。']], ans: 0, add: '$T$ 變 $\\frac{1}{8}$ 倍' },
      { q: '$T^2\\propto r^3$，所以 $r^3$ 變成？', opts: [['$\\frac{1}{8}$', '左邊是 $T$ 的平方。'], ['$\\frac{1}{64}$']], ans: 1, add: '$r^3$ 變 $\\frac{1}{64}$ 倍' },
      { q: '$r$ 變成？', opts: [['$\\frac{1}{4}$，因為 4 × 4 × 4 = 64'], ['$\\frac{1}{8}$', '8 × 8 = 64 是平方，這裡是三次方。']], ans: 0, add: '$r$ 變 $\\frac{1}{4}$ 倍' },
      { q: '重力和 $r^2$ 成反比，變成？', opts: [['4 倍', '距離要平方。'], ['16 倍']], ans: 1, add: '$F$ 變 16 倍' }] } },
  });
})();
;
/* js/links.js */
/*
 * links.js：山中湖地圖的地點，以及概念之間的連線。
 * spots：關卡 id → [x, y, 概念名稱, 圖示]（世界座標 1600 × 800）
 * links：[先會的關卡, 教這件事的步驟, 接著學的關卡, 為什麼需要它]
 *   連線是依各關教學內容整理的，不是課本原文；步驟編號指向那一關的「一步步學」。改了教學步驟的順序，這裡要一起改。
 */
(function () {
  const G = {
    scale: '<path d="M6 32L32 6l10 10-26 26z"/><path d="M13 25l4 4M19 19l6 6M25 13l4 4"/>',
    atom: '<ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(35 24 24)"/><ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(-35 24 24)"/><circle cx="24" cy="24" r="4" class="f"/>',
    forces: '<path d="M24 4v12M24 44V32M4 24h12M44 24H32M19 11l5 5 5-5M19 37l5-5 5 5M11 19l5 5-5 5M37 19l-5 5 5 5"/>',
    coulomb: '<circle cx="13" cy="24" r="9.500"/><circle cx="35" cy="24" r="9.500"/><path d="M9 24h8M13 20v8M31 24h8"/>',
    decay: '<path d="M11 5h26M11 43h26M14 5q0 14 10 19Q14 29 14 43M34 5q0 14-10 19 10 5 10 19"/><path d="M19 40q5-7 10 0z" class="f"/>',
    graph: '<path d="M7 5v36h36"/><path d="M12 35L24 21l7 5L42 9"/>',
    force: '<rect x="5" y="16" width="24" height="17" rx="3"/><circle cx="12" cy="38" r="4"/><circle cx="24" cy="38" r="4"/><path d="M33 24h12M39 18l6 6-6 6"/>',
    spring: '<path d="M10 5h28M24 5v5l9 4-18 6 18 6-18 6 9 4v3"/><rect x="17" y="37" width="14" height="8" rx="2" class="f"/>',
    orbit: '<ellipse cx="24" cy="24" rx="20" ry="13"/><circle cx="31" cy="24" r="5.500" class="f"/><circle cx="8" cy="17" r="4" class="w"/>',
    induct: '<path d="M10 8v16a14 14 0 0 0 28 0V8h-9v16a5 5 0 0 1-10 0V8zM10 15h9M29 15h9"/>',
    home: '<path d="M17 34h14M19 41h10M24 6a13 13 0 0 0-8 23c1 1 2 2.500 2 5h12c0-2.500 1-4 2-5a13 13 0 0 0-8-23z"/>',
    em: '<path d="M24 22v22M16 44h16"/><circle cx="24" cy="18" r="4" class="f"/><path d="M14 28a14 14 0 0 1 0-20M34 28a14 14 0 0 0 0-20M8 33a22 22 0 0 1 0-30M40 33a22 22 0 0 0 0-30"/>',
    wave: '<path d="M3 24q5-19 10.500 0t10.500 0 10.500 0 10.500 0"/>',
    refract: '<path d="M4 25h40"/><path d="M9 5l15 20 7 19"/><path d="M24 8v34" stroke-dasharray="2 5"/>',
    fringe: '<path d="M8 8v32M16 5v38M24 3v42M32 5v38M40 8v32"/>',
    doppler: '<circle cx="24" cy="24" r="20"/><circle cx="28" cy="24" r="13"/><circle cx="32" cy="24" r="6"/><circle cx="34" cy="24" r="1.500" class="f"/>',
    energy: '<path d="M4 8Q24 66 44 8"/><circle cx="9" cy="12" r="4.500" class="f"/>',
    heat: '<path d="M19 28V9a5 5 0 0 1 10 0v19a9 9 0 1 1-10 0z"/><circle cx="24" cy="35" r="4" class="f"/><path d="M24 31V17"/>',
    eff: '<path d="M4 13h28M4 23h14q6 0 6 7v14M4 13v10M32 8l11 10-11 10v-5H18"/>',
    nuke: '<circle cx="15" cy="24" r="8"/><circle cx="35" cy="24" r="6"/><path d="M25 9l-2 5M25 39l-2-5M31 7l-3 6M31 41l-3-6"/>',
    black: '<circle cx="24" cy="24" r="9" class="f"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M10 38l4-4M34 14l4-4"/>',
    photo: '<path d="M4 41h40"/><path d="M6 8l5 3-2 5 5 3-2 5 5 3"/><path d="M24 36l9-15M27 22l6-1 1 6"/><circle cx="37" cy="12" r="5" class="f"/>',
    matter: '<path d="M4 38q5-26 10-13t10-18 10 18 10 13"/><circle cx="24" cy="38" r="3.500" class="f"/>',
    spectrum: '<rect x="4" y="12" width="40" height="24" rx="4"/><path d="M12 12v24M19 12v24M31 12v24M36 12v24"/>',
  };
  WL.LAKE = {
    w: 1600, h: 800,
    places: [
      { n: '起點碼頭', x: 92, y: 505, at: [150, 610] }, { n: '礦石洞', x: 262, y: 92, at: [250, 300] }, { n: '山坡草原', x: 424, y: 584, at: [610, 690] },
      { n: '湖心', x: 790, y: 556, at: [810, 400] }, { n: '溫泉谷', x: 1486, y: 470, at: [1310, 480] }, { n: '觀星峰', x: 1284, y: 168, at: [860, 120] },
    ],
    vault: [1480, 178],
    spots: {
      scale: [150, 610, '單位與數量級'],
      atom: [385, 168, '原子的結構'], forces: [168, 200, '四種基本力'], decay: [168, 366, '放射性'], coulomb: [372, 348, '靜電力'],
      graph: [340, 662, '運動與圖表'], force: [530, 650, '牛頓運動定律'], orbit: [715, 664, '天體運動'], spring: [900, 650, '彈力與摩擦力'],
      fringe: [700, 262, '光的干涉'], em: [990, 268, '電磁波'], refract: [845, 330, '反射與折射'], doppler: [585, 368, '都卜勒效應'], wave: [748, 442, '波的性質'], induct: [1075, 396, '電磁感應'], home: [960, 512, '家庭用電'],
      energy: [1115, 628, '能量守恆'], heat: [1276, 312, '熱與溫度'], eff: [1282, 500, '能量轉換與效率'], nuke: [1420, 632, '質能與核能'],
      spectrum: [596, 122, '原子光譜'], matter: [748, 140, '物質波'], photo: [960, 140, '光電效應'], black: [1112, 122, '黑體輻射'],
    },
    glyph: G,
    links: [
      ['scale', 8, 'graph', '公尺和秒：速度的單位就是用它們組成的'],
      ['scale', 15, 'force', '牛頓、焦耳這些單位怎麼拆開'],
      ['scale', 2, 'atom', '原子和原子核有多小，用 10 的次方比'],
      ['scale', 13, 'em', '波長常用奈米 nm，要會換算成公尺'],
      ['atom', 7, 'forces', '正電全擠在很小的原子核裡'],
      ['atom', 9, 'decay', '原子核由質子和中子組成'],
      ['atom', 3, 'coulomb', '電子帶負電，原子裡有正電也有負電'],
      ['atom', 7, 'spectrum', '原子中心是原子核，電子在外面'],
      ['forces', 5, 'decay', '弱力會讓中子變身，這就是 β 衰變'],
      ['forces', 2, 'nuke', '強力把質子和中子黏在一起'],
      ['forces', 6, 'spring', '摩擦力、正向力的本質是電磁力'],
      ['decay', 7, 'nuke', '原子核可以變成另一種原子核'],
      ['coulomb', 10, 'orbit', '和距離平方成反比，萬有引力也一樣'],
      ['coulomb', 1, 'em', '先認識電荷，再看它振動時發生什麼事'],
      ['graph', 6, 'force', '加速度：每秒速度變化多少'],
      ['graph', 3, 'energy', '速度怎麼算，動能和它有關'],
      ['force', 10, 'spring', '合力為零時，力剛好互相抵銷'],
      ['force', 1, 'orbit', '慣性：沒有受力就會直線飛走'],
      ['force', 3, 'energy', '力會讓物體加速，也把能量交給它'],
      ['spring', 8, 'energy', '摩擦力會讓力學能變少'],
      ['wave', 5, 'em', '波速、頻率、波長的關係 v = fλ'],
      ['wave', 8, 'refract', '進入不同介質，頻率不變、波速改變'],
      ['wave', 3, 'fringe', '波長、波峰和波谷'],
      ['wave', 7, 'doppler', '波速由介質決定，和波源無關'],
      ['em', 4, 'refract', '光是一種電磁波'],
      ['refract', 8, 'fringe', '光是粒子還是波，靠干涉來判斷'],
      ['induct', 9, 'em', '磁場改變會產生電'],
      ['induct', 13, 'home', '家裡的電，就是用電磁感應發出來的'],
      ['em', 5, 'black', '紅外線、可見光、紫外線怎麼排'],
      ['em', 6, 'photo', '頻率越高，波長越短'],
      ['home', 4, 'eff', '功率大的電器，用電比較多'],
      ['energy', 6, 'heat', '動能：分子跑得越快，動能越大'],
      ['energy', 11, 'eff', '總能量永遠守恆，只是換了形式'],
      ['energy', 11, 'photo', '能量守恆：給的 ＝ 用掉的 ＋ 剩下的'],
      ['heat', 5, 'eff', '熱會從高溫流向低溫'],
      ['heat', 8, 'black', '絕對溫度 K'],
      ['black', 6, 'photo', '能量一份一份給，每份 E = hf'],
      ['photo', 6, 'spectrum', '光子的能量 E = hf'],
      ['photo', 5, 'matter', '光是一顆一顆的光子'],
      ['fringe', 7, 'matter', '亮紋和暗紋是怎麼來的'],
    ],
  };
  /** 普通版的 id 是「簡單版 id + 2」，地點、圖示、連線都共用 */
  WL.baseId = id => WL.LAKE.spots[id] ? id : String(id).replace(/\d$/, '');
  WL.glyph = id => WL.LAKE.glyph[WL.baseId(id)];
  /** 這一關要先會什麼、學完可以去哪裡。普通版要先會的，是同一個地點的簡單版 */
  WL.before = id => WL.baseId(id) !== id ? [{ id: WL.baseId(id), step: 1, why: '簡單版的基本觀念' }].concat(WL.before(WL.baseId(id))) : WL.LAKE.links.filter(l => l[2] === id).map(l => ({ id: l[0], step: l[1], why: l[3] }));
  WL.next = id => WL.LAKE.links.filter(l => l[0] === WL.baseId(id)).map(l => ({ id: WL.baseId(id) !== id && WL.find(l[2] + '2') ? l[2] + '2' : l[2], step: l[1], why: l[3] }));
  WL.spotName = id => WL.LAKE.spots[WL.baseId(id)][2] + (WL.baseId(id) !== id ? '（普通）' : '');
})();

/*
 * 跟不上時走回去學：記住從哪一關的哪一步離開，學完可以直接走回來。只存在這個分頁（sessionStorage）。
 * 自己跑去別的關卡時就清掉，不會一直跟著。
 */
(function () {
  const KEY = 'gp_core_back', read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } }, write = v => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  WL.backTo = () => read().pop() || null;
  WL.detour = (id, at, to, step) => { const s = read(); s.push({ id, at, to }); write(s.slice(-6)); location.hash = `level-${to}-${step}`; };
  WL.arrive = id => { let s = read(); while (s.length && s[s.length - 1].id === id) s.pop(); if (s.length && s[s.length - 1].to !== id) s = []; write(s); };
  /** 每一步的老師列都有的兩個按鈕 */
  WL.helpRow = (id, at) => { const b = WL.backTo(), pre = WL.before(id).length; return (pre ? '<button type="button" data-help>跟不上？</button>' : '') + (b ? `<button type="button" class="bk" data-back>${WL.icon('back')}走回${WL.esc(WL.spotName(b.id))}</button>` : ''); };
  WL.helpBind = (box, id, at) => {
    const h = box.querySelector('[data-help]'), k = box.querySelector('[data-back]'), b = WL.backTo(); if (k) k.onclick = () => { location.hash = `level-${b.id}-${b.at}`; };
    if (h) h.onclick = () => {
      // 一次只推薦一個：先推還沒學過的，不是這個再換下一個
      const P = WL.before(id).slice().sort((a, c) => WL.stars(WL.find(a.id))[0] - WL.stars(WL.find(c.id))[0]); let n = 0;
      const d = document.createElement('dialog'); d.className = 'helpd'; d.setAttribute('aria-labelledby', 'hd-t');
      const paint = () => {
        const q = P[n]; d.innerHTML = `<div class="g-head"><h2 id="hd-t">跟不上沒關係</h2><button type="button" class="ib" data-x aria-label="關閉">${WL.icon('x')}</button></div>
          <div class="say">${WL.bird('think')}<p>是不是這裡還不熟？<br><b>${WL.esc(q.why)}</b></p></div><button type="button" class="btn big wide" data-go>走回${WL.esc(WL.spotName(q.id))}${WL.baseId(id) === q.id ? '（簡單版）' : ''}看一下${WL.icon('next')}</button><p class="hdn">學完按「走回」，就會回到這裡的第 ${at} 步。</p>${P.length > 1 ? '<button type="button" class="link" data-nx>不是這個，換一個</button>' : ''}`;
        d.querySelector('[data-go]').onclick = () => { d.close(); WL.detour(id, at, q.id, q.step); }; const x = d.querySelector('[data-nx]'); if (x) x.onclick = () => { n = (n + 1) % P.length; paint(); };
      };
      document.body.appendChild(d); d.onclose = () => d.remove(); d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }; paint(); d.showModal();
    };
  };
})();
;
/* js/lake.js */
/*
 * lake.js：首頁的山中湖。滿版地圖，水宮鳥可以走到（或游到）任何地方；二十四個地點是二十四關，之間的小路是概念連線。
 * 點地點：水宮鳥走過去，打開說明卡，並亮起「先會這些」和「接著學」的路。點空地：走到那裡。方向鍵也能走。
 * 拖曳移動地圖、滾輪或兩指縮放。資料在 links.js。
 */
(function () {
  const { $, $$, esc, tex, icon, store } = WL, D = WL.LAKE, NS = 'http://www.w3.org/2000/svg', COL = ['#C98A1B', '#7A5BD6', '#2E9E5B', '#2F6FE0', '#E0643A', '#4133C4'];
  const f1 = v => v.toFixed(1), lerp = (a, b, t) => a + (b - a) * t;

  // ---------- 景色 ----------
  const LAKE = 'M520 330C560 214 700 196 830 206C985 188 1110 214 1150 312C1192 420 1120 520 1010 556C900 592 760 574 660 540C560 508 486 432 520 330z';
  const FUJI = 'M392 214C560 190 676 120 768 30Q786 12 804 14L826 20L852 12L878 20L902 13Q920 12 938 30C1030 120 1150 190 1330 214z';
  const at = (x, y, s, b) => `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`, shade = (rx, o) => `<ellipse cx="6" cy="2" rx="${rx}" ry="${rx * .28}" fill="#1F4A55" opacity="${o || .16}"/>`;
  const PINE = [['#3E9A7C', '#2F7F68'], ['#58B08A', '#44987A'], ['#2F8572', '#246D5E']];
  const pine = (x, y, s, i) => { const [a, b] = PINE[(i || 0) % 3]; return at(x, y, s, shade(19) + `<path d="M-3 -10h6v12h-6z" fill="#7D5A47"/>${[[0, 21], [-17, 17], [-33, 12.500]].map(([dy, w]) => `<path d="M0 ${dy - 31}Q${w * .5} ${dy - 16} ${w} ${dy - 9}Q${w * .5} ${dy - 4} 0 ${dy - 6}T-${w} ${dy - 9}Q-${w * .5} ${dy - 16} 0 ${dy - 31}z" fill="${b}"/><path d="M0 ${dy - 31}Q-${w * .5} ${dy - 16} -${w} ${dy - 9}Q-${w * .5} ${dy - 5} -1 ${dy - 6}z" fill="${a}"/>`).join('')}`); };
  /** 圓樹：綠葉或櫻花 */
  const tree = (x, y, s, pink) => { const [a, b, c] = pink ? ['#F6A6C4', '#FBC3D8', '#FFE1EC'] : ['#58B27C', '#7CC98F', '#A8DFA9']; return at(x, y, s, shade(24) + `<path d="M-6 2Q-3 -8 -4 -28H5Q3 -8 7 2Q0 5 -6 2z" fill="#7D5A47"/><path d="M1 -14L10 -26" stroke="#7D5A47" stroke-width="4" stroke-linecap="round"/><path d="M-30 -30a15 15 0 0 1 8 -24a19 19 0 0 1 34 -8a17 17 0 0 1 20 23a14 14 0 0 1 -8 21a40 20 0 0 1 -46 0a13 13 0 0 1 -8 -12z" fill="${a}"/><path d="M-26 -36a13 13 0 0 1 9 -18a17 17 0 0 1 29 -6a14 14 0 0 1 13 20q-26 14 -51 4z" fill="${b}"/>${[[-13, -48, 4.500], [2, -56, 5.500], [14, -46, 4], [-3, -42, 3], [-19, -38, 2.500]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${c}"/>`).join('')}`); };
  const rock = (x, y, s) => at(x, y, s, shade(22, .14) + '<path d="M-20 0L-14 -16L1 -23L15 -14L21 0z" fill="#9A90CB"/><path d="M-14 -16L1 -23L-1 -9L-20 0z" fill="#CFC9EC"/><path d="M1 -23L15 -14L-1 -9z" fill="#B5ACDF"/>');
  const gem = (x, y, s, a, b) => at(x, y, s, `<ellipse cx="0" cy="0" rx="26" ry="8" fill="${b}" opacity=".35"/>` + [[-11, 0, .72, -16], [11, 1, .62, 17], [0, 2, 1, 0]].map(q => `<g transform="translate(${q[0]} ${q[1]}) rotate(${q[3]}) scale(${q[2]})"><path d="M0 -42L10 -29L7 0H-7L-10 -29z" fill="${a}"/><path d="M0 -42L-10 -29L-7 0H-1L-2 -28z" fill="${b}"/><path d="M0 -42L10 -29L-2 -28z" fill="#fff" opacity=".6"/></g>`).join(''));
  const steam = (x, y, d) => `<path class="steam" style="animation-delay:${d}s" d="M${x} ${y}q-9 -11 0 -22t0 -22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
  const ripple = (x, y, w, o) => `<path d="M${x} ${y}q${w / 4} -5 ${w / 2} 0t${w / 2} 0" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity="${o || .5}"/>`;
  const glint = (x, y, s, d) => `<path class="tw" style="animation-delay:${d}s" transform="translate(${x} ${y}) scale(${s})" d="M0 -9Q1 -1 9 0Q1 1 0 9Q-1 1 -9 0Q-1 -1 0 -9z" fill="#fff"/>`;
  const isle = (x, y, i) => at(x, y, 1, `<ellipse cy="33" rx="66" ry="21" fill="#2F78C4" opacity=".22"/><ellipse cy="25" rx="61" ry="20" fill="#D8F6F3" opacity=".75"/><ellipse cy="23" rx="54" ry="17" fill="#E2C79B"/><ellipse cy="19" rx="54" ry="17" fill="#FBEBCB"/><ellipse cy="15" rx="45" ry="13" fill="#7CC98F"/><ellipse cy="13" rx="45" ry="12" fill="#A5DDA6"/>`) + (i % 2 ? pine(x + 40, y + 16, .42, i) : tree(x + 41, y + 17, .4, true));
  /** 有厚度的台地：側面、底下的影子、上緣亮邊 */
  const terrace = (d, top, side, dy) => `<path d="${d}" transform="translate(6 ${dy + 10})" fill="#2B6B62" opacity=".13"/><path d="${d}" transform="translate(0 ${dy})" fill="${side}"/><path d="${d}" transform="translate(0 ${dy * .45})" fill="${side}"/><path d="${d}" fill="${top}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3" opacity=".45"/>`;
  const cloud = (x, y, s, o) => at(x, y, s, `<path d="M-92 0a17 17 0 0 1 14 -27a27 27 0 0 1 45 -14a36 36 0 0 1 62 3a24 24 0 0 1 41 14a16 16 0 0 1 12 24z" fill="url(#lkC)" opacity="${o || .9}"/>`);
  const swan = (x, y, s) => at(x, y, s, '<ellipse cx="2" cy="4" rx="26" ry="5" fill="#fff" opacity=".35"/><path d="M-22 -8Q-20 4 0 4Q22 4 26 -14Q14 -10 6 -14Q-8 -20 -13 -9Q-20 -18 -16 -27Q-14 -34 -20 -34Q-26 -33 -26 -27Q-26 -17 -22 -8z" fill="#fff"/><path d="M-26 -31l-9 4 9 2z" fill="#FF9A4D"/><circle cx="-21" cy="-30" r="1.500" fill="#2B2C40"/><path d="M-6 -7Q8 -6 18 -9" stroke="#D5DBF2" stroke-width="2.500" fill="none" stroke-linecap="round"/>');
  const tuft = (x, y, c) => `<path d="M${x - 5} ${y}l-3 -8M${x} ${y}v-10M${x + 5} ${y}l3 -8" stroke="${c}" stroke-width="2.400" stroke-linecap="round" fill="none"/>`;
  const flower = (x, y, c) => `<g fill="${c}"><circle cx="${x - 3}" cy="${y}" r="2.800"/><circle cx="${x + 3}" cy="${y}" r="2.800"/><circle cx="${x}" cy="${y - 3}" r="2.800"/><circle cx="${x}" cy="${y + 3}" r="2.800"/></g><circle cx="${x}" cy="${y}" r="2" fill="#FFF3C9"/>`;
  const scenery = () => {
    const S = D.spots, tw = [], star = Array.from({ length: 170 }, (_, i) => { const x = -800 + (i * 7919) % 3200, y = -490 + (i * 104729) % 470; if (i % 13) return `<circle cx="${x}" cy="${y}" r="${1 + i % 3 * .4}" fill="#fff" opacity="${(.85 - (y + 490) / 640).toFixed(2)}"/>`; tw.push(glint(x, y, .5 + i % 4 * .12, i % 5 * .6)); return ''; }).join('');
    const free = (x, y, r) => Object.values(S).every(q => Math.hypot(q[0] - x, (q[1] + 12 - y) * 1.050) > r) && D.places.every(q => Math.abs(q.x - x) > 116 || Math.abs(q.y - y) > 34);
    const sprinkle = (n, x0, y0, w, h, f) => Array.from({ length: n }, (_, i) => { const x = x0 + (i * 7919 + n * 31) % 997 / 997 * w, y = y0 + (i * 104729 + n * 17) % 991 / 991 * h; return free(x, y, 74) ? f(Math.round(x), Math.round(y), i) : ''; }).join('');
    const wood = Array.from({ length: 92 }, (_, i) => { const x = -800 + i * 35 + (i * 37) % 17, k = x > 380 && x < 1330; return pine(x, (k ? 209 : 216) + (i * 53) % 12, .34 + (i * 29) % 10 / 50, i); }).join('');
    return `<svg class="land" viewBox="-800 -500 3200 1800" aria-hidden="true" preserveAspectRatio="none">
      <defs><linearGradient id="lkS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F2150"/><stop offset=".38" stop-color="#3E3A92"/><stop offset=".62" stop-color="#7A6BD3"/><stop offset=".78" stop-color="#C79BDD"/><stop offset=".9" stop-color="#F8BFC6"/><stop offset="1" stop-color="#FFE3C2"/></linearGradient>
        <linearGradient id="lkF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E57B8"/><stop offset=".6" stop-color="#8179D2"/><stop offset="1" stop-color="#B7AEE9"/></linearGradient>
        <linearGradient id="lkR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E7FD6"/><stop offset="1" stop-color="#D3B5E6"/></linearGradient>
        <linearGradient id="lkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD0A4"/><stop offset=".3" stop-color="#ABDDB0"/><stop offset="1" stop-color="#D6F0C4"/></linearGradient>
        <linearGradient id="lkW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9BDF2"/><stop offset=".3" stop-color="#93C3F5"/><stop offset=".7" stop-color="#5FA8EA"/><stop offset="1" stop-color="#4C93DC"/></linearGradient>
        <linearGradient id="lkB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4C93DC"/><stop offset="1" stop-color="#8CCBF2"/></linearGradient>
        <linearGradient id="lkC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient>
        <linearGradient id="lkH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#FFF3E6" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <linearGradient id="lk2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAE5FA"/><stop offset="1" stop-color="#CFC7EF"/></linearGradient>
        <linearGradient id="lk3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C6ECB4"/><stop offset="1" stop-color="#A6DC9C"/></linearGradient>
        <linearGradient id="lk5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0DF"/><stop offset="1" stop-color="#FBD6BD"/></linearGradient>
        <radialGradient id="lkL"><stop offset="0" stop-color="#F3FBD2" stop-opacity=".9"/><stop offset="1" stop-color="#F3FBD2" stop-opacity="0"/></radialGradient><radialGradient id="lkO"><stop offset="0" stop-color="#FFF6D6" stop-opacity=".95"/><stop offset="1" stop-color="#FFE0B8" stop-opacity="0"/></radialGradient>
        <clipPath id="lkP"><path d="${LAKE}"/></clipPath></defs>
      <rect x="-800" y="-500" width="3200" height="730" fill="url(#lkS)"/>${star}
      <circle cx="1400" cy="150" r="210" fill="url(#lkO)"/><circle cx="1400" cy="128" r="30" fill="#FFF7DC"/>
      <path d="M-800 226L-640 96L-520 168L-360 60L-210 160L-60 84L70 168L210 92L330 160L440 118L560 190V240H-800zM1180 200L1290 128L1370 176L1500 96L1620 170L1760 74L1900 160L2060 82L2200 164L2400 90V240H1180z" fill="url(#lkR)"/><path d="M-360 60L-392 84L-366 92L-344 80L-318 96zM210 92L186 107L208 110L222 104L238 108zM1500 96L1474 114L1496 118L1514 110L1530 118zM1760 74L1728 97L1756 100L1776 90L1796 100z" fill="#fff" opacity=".75"/>
      <path d="${FUJI}" fill="url(#lkF)"/><path d="M902 13Q920 12 938 30C1030 120 1150 190 1330 214H860L880 120z" fill="#463F9C" opacity=".2"/>
      <path d="M768 30Q786 12 804 14L826 20L852 12L878 20L902 13Q920 12 938 30C958 50 978 68 1000 86L972 80L960 102L934 82L918 116L892 86L868 124L846 88L822 112L802 84L776 104L758 82L716 90C736 70 752 48 768 30z" fill="#fff"/><path d="M902 13Q920 12 938 30C958 50 978 68 1000 86L972 80L960 102L934 82L918 116L892 86L884 44z" fill="#CFCBF2" opacity=".75"/>
      <rect x="-800" y="120" width="3200" height="110" fill="url(#lkH)"/>${cloud(470, 176, .9, .8)}${cloud(1210, 186, 1, .85)}${cloud(-190, 150, 1.200, .7)}${cloud(1740, 150, 1.300, .7)}${cloud(120, 64, .7, .5)}
      <path d="M-800 226Q-300 188 60 206T420 204Q640 196 830 200T1260 204Q1480 194 1740 212T2400 208V1300H-800z" fill="url(#lkG)"/>${wood}
      ${[[-300, 420, 340, 130], [230, 520, 260, 80], [1700, 460, 300, 150], [620, 830, 520, 90], [1250, 800, 300, 80], [1130, 250, 160, 50]].map(q => `<ellipse cx="${q[0]}" cy="${q[1]}" rx="${q[2]}" ry="${q[3]}" fill="url(#lkL)"/>`).join('')}

      ${terrace('M74 186Q66 110 176 98T402 106Q474 132 470 230T434 408Q338 456 172 436T54 330Q42 256 74 186z', 'url(#lk2)', '#A093D6', 24)}
      <path d="M96 420l8 22M150 436l3 24M232 442l-3 24M318 436l-6 23M392 418l-9 21" stroke="#8476C2" stroke-width="3" opacity=".6"/>
      ${terrace('M1194 228Q1310 184 1450 236T1560 420Q1566 556 1480 672T1156 712Q1030 704 1042 630T1184 528Q1226 450 1198 380T1194 228z', 'url(#lk5)', '#E3A98A', 20)}
      ${terrace('M262 616Q420 556 620 584T978 602Q1012 666 962 720T600 744T284 722Q232 684 262 616z', 'url(#lk3)', '#6FB878', 20)}
      <path d="M205 650Q270 700 340 690T530 680T715 694T900 680T1115 656T1420 662" fill="none" stroke="#E6CF9F" stroke-width="25" stroke-linecap="round"/><path d="M205 648Q270 698 340 688T530 678T715 692T900 678T1115 654T1420 660" fill="none" stroke="#FBEFD2" stroke-width="20" stroke-linecap="round"/>

      <path d="M-800 560Q-300 520 30 560T262 640Q232 760 60 800T-800 860z" fill="#E6CF9F"/><path d="M-800 556Q-300 516 30 556T258 634Q228 750 60 790T-800 850z" fill="#FDF0D5"/><path d="M-800 620Q-300 566 0 604T196 668Q170 744 30 770T-800 1000z" fill="#C9F1F0"/><path d="M-800 632Q-300 580 -8 616T180 670Q156 734 26 758T-800 980z" fill="url(#lkB)"/>${ripple(-60, 668, 70)}${ripple(20, 726, 60)}${ripple(-220, 706, 90)}${ripple(-330, 660, 70)}

      <path d="${LAKE}" transform="translate(4 12)" fill="#2B6B62" stroke="#2B6B62" stroke-width="40" stroke-linejoin="round" opacity=".12"/><path d="${LAKE}" fill="#E6CF9F" stroke="#E6CF9F" stroke-width="40" stroke-linejoin="round"/><path d="${LAKE}" transform="translate(0 -4)" fill="#FDF0D5" stroke="#FDF0D5" stroke-width="36" stroke-linejoin="round"/>
      <path id="lkpath" d="${LAKE}" fill="#C9F1F0" stroke="#fff" stroke-width="5"/><path d="${LAKE}" transform="translate(837 385) scale(.955) translate(-837 -385)" fill="url(#lkW)"/><path d="${LAKE}" transform="translate(840 412) scale(.74 .66) translate(-840 -400)" fill="#3F86D3" opacity=".22"/>
      <g clip-path="url(#lkP)"><g transform="translate(0 412) scale(1 -.98)" opacity=".34"><path d="${FUJI}" fill="#6B62C4"/><path d="M768 30Q786 12 804 14L902 13Q920 12 938 30L1000 86L960 102L918 116L868 124L822 112L776 104L716 90z" fill="#fff"/></g>${[[600, 246, 150], [760, 232, 180], [960, 240, 140], [700, 300, 90], [900, 292, 100], [1060, 300, 60]].map(q => `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="3.500" rx="1.700" fill="#fff" opacity=".45"/>`).join('')}</g>
      ${[[610, 312, 60], [784, 392, 70], [930, 432, 70], [640, 476, 60], [1010, 346, 50], [700, 520, 60], [1070, 474, 46], [548, 420, 40]].map(q => ripple(...q)).join('')}
      ${at(868, 452, 1, '<ellipse cx="0" cy="16" rx="36" ry="6" fill="#2F78C4" opacity=".3"/><path d="M-30 0Q0 7 30 0L20 15Q0 19 -20 15z" fill="#D9673A"/><path d="M-30 0Q0 7 30 0L28 4Q0 11 -28 4z" fill="#FF9A6B"/><path d="M0 -48V2" stroke="#7D5A47" stroke-width="3.500"/><path d="M3 -46Q28 -26 27 -5Q14 -8 3 -5z" fill="#fff"/><path d="M-3 -38Q-20 -20 -19 -5Q-10 -8 -3 -5z" fill="#E4E0FA"/>')}${swan(604, 462, .62)}${swan(570, 450, .46)}
      ${['fringe', 'em', 'refract', 'doppler', 'wave', 'induct', 'home'].map((k, i) => isle(S[k][0], S[k][1], i)).join('')}

      ${at(204, 648, 1, '<path d="M0 0L104 22L98 44L-8 20z" fill="#8A6246"/><path d="M0 -6L104 16L98 36L-8 12z" fill="#C99A68"/>' + [0, 1, 2, 3, 4, 5].map(i => `<path d="M${14 + i * 16} ${-3 + i * 3.400}l-7 19" stroke="#A67A4E" stroke-width="2"/>`).join('') + [0, 1, 2].map(i => `<path d="M${8 + i * 44} ${-6 + i * 9}v-16" stroke="#7D5A47" stroke-width="6" stroke-linecap="round"/>`).join('') + '<path d="M8 -20Q30 -8 52 -11Q76 0 96 -3" fill="none" stroke="#FDF0D5" stroke-width="2.500"/>')}
      ${at(-46, 640, 1, shade(22) + '<path d="M-15 0L-10 -74H10L15 0z" fill="#fff"/><path d="M-13.500 -22L-12 -42H12L13.500 -22zM-10.600 -62L-10 -74H10L10.600 -62z" fill="#F07F6B"/><path d="M0 -74H10L15 0H4z" fill="#5547DC" opacity=".1"/><path d="M-13 -76h26v5h-26z" fill="#3A3180"/><path d="M-8 -90h16v14h-16z" fill="#FFE07A"/><path d="M-11 -90Q0 -106 11 -90z" fill="#F07F6B"/>')}

      ${at(82, 296, 1, '<path d="M-50 40Q-56 -34 -20 -44Q6 -58 30 -38Q56 -26 50 40z" fill="#8D80CC"/><path d="M-50 40Q-56 -34 -20 -44Q-6 -50 2 -48Q-30 -20 -30 40z" fill="#B5ABE4"/><path d="M-27 40Q-28 -14 0 -18T28 40z" fill="#2E2566"/><path d="M-15 40Q-14 4 0 0T17 40z" fill="#FFC83D" opacity=".3"/><path d="M-31 40V-6M31 40V-6" stroke="#8A6246" stroke-width="7" stroke-linecap="round"/><path d="M-37 -9H37" stroke="#A67A4E" stroke-width="9" stroke-linecap="round"/><path d="M-9 40L-18 60M9 40L16 60M-13 48H12M-17 56H15" stroke="#7D5A47" stroke-width="3"/>')}
      ${gem(268, 292, .95, '#8E6BE8', '#C0A8FA')}${gem(442, 268, .62, '#4FA8F0', '#A5DAFF')}${gem(66, 414, .55, '#F07FB0', '#FFC0DA')}${gem(284, 420, .5, '#4FA8F0', '#A5DAFF')}${rock(272, 168, .95)}${rock(300, 174, .55)}${rock(98, 190, .6)}${rock(420, 414, .7)}
      ${at(1500, 326, 1, '<ellipse cx="0" cy="26" rx="66" ry="25" fill="#E3A98A"/><ellipse cx="0" cy="22" rx="66" ry="25" fill="#fff"/><ellipse cx="0" cy="22" rx="57" ry="19" fill="#6CCBDD"/><ellipse cx="-8" cy="18" rx="34" ry="9" fill="#B5EEF0"/><ellipse cx="-34" cy="66" rx="42" ry="16" fill="#E3A98A"/><ellipse cx="-34" cy="62" rx="42" ry="16" fill="#fff"/><ellipse cx="-34" cy="62" rx="35" ry="11.500" fill="#7FD6E2"/><path d="M-26 44q-3 8 -5 14" stroke="#B5EEF0" stroke-width="9" stroke-linecap="round"/>')}
      ${at(1392, 404, 1, shade(40) + '<path d="M-28 0V-30H28V0z" fill="#FBEBCB"/><path d="M6 0V-30H28V0z" fill="#EFD3AC"/><path d="M-38 -28L-22 -52H22L38 -28z" fill="#5A4FB0"/><path d="M-38 -28L-22 -52H0L-8 -28z" fill="#7A6FD0"/><path d="M-11 0V-19H11V0z" fill="#7D5A47"/><path d="M-13 -21H13V-10H7V-20M0 -21V-10" fill="#F07F6B"/><path d="M-13 -21H13V-11H-13z" fill="#F07F6B"/><path d="M-4.500 -20v9M4.500 -20v9" stroke="#fff" stroke-width="1.500"/>')}
      ${at(1186, 700, 1, '<ellipse cy="4" rx="40" ry="14" fill="#E3A98A"/><ellipse rx="40" ry="14" fill="#fff"/><ellipse rx="33" ry="10" fill="#6CCBDD"/><ellipse cx="-5" cy="-2" rx="18" ry="4.500" fill="#B5EEF0"/>')}
      ${at(1246, 104, .92, '<path d="M-70 46Q-40 6 0 6T74 46z" fill="#9B90DA"/><path d="M-24 12V-10H24V12z" fill="#E9E6FC"/><path d="M4 12V-10H24V12z" fill="#CFC9EC"/><path d="M-27 -10A27 25 0 0 1 27 -10z" fill="#fff"/><path d="M8 -34A27 25 0 0 1 27 -10H10z" fill="#DAD5F6"/><path d="M0 -32L17 -54L27 -46L11 -24z" fill="#FFC83D"/><path d="M-6 12V-2H6V12z" fill="#5A4FB0"/>')}
      ${at(462, 66, .8, '<path d="M0 -44C26 -44 34 -20 22 0L8 20H-8L-22 0C-34 -20 -26 -44 0 -44z" fill="#FF9A6B"/><path d="M0 -44C10 -36 12 -4 5 20H-5C-12 -4 -10 -36 0 -44z" fill="#FFE07A"/><path d="M-22 0C-34 -20 -26 -44 0 -44C-20 -34 -20 -8 -8 20z" fill="#F07F6B"/><path d="M-7 20L-5 31M7 20L5 31" stroke="#7D5A47" stroke-width="1.500"/><path d="M-7 31h14l-2 10H-5z" fill="#A67A4E"/>')}
      ${at(D.vault[0], D.vault[1], 1, '<ellipse cy="36" rx="66" ry="19" fill="#2B6B62" opacity=".14"/><ellipse cy="30" rx="60" ry="17" fill="#6A5FC4"/><ellipse cy="25" rx="60" ry="17" fill="#A79DEB"/><ellipse cy="25" rx="44" ry="11" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="9 7" opacity=".8"/><path d="M-34 24L-20 -10M34 24L20 -10" stroke="#5A4FB0" stroke-width="7" stroke-linecap="round"/>')}

      ${sprinkle(46, 268, 600, 700, 130, (x, y, i) => i % 3 ? flower(x, y, ['#FF9FB8', '#fff', '#FFD24D', '#B79CF5'][i % 4]) : tuft(x, y, '#5FAE6C'))}${sprinkle(70, -700, 260, 2900, 640, (x, y, i) => (x > 470 && x < 1200 && y < 600) || (x > 1040 && x < 1570) || x < 480 && y < 470 && x > 40 || (x < 270 && y > 540) || (x > 240 && x < 1010 && y > 570 && y < 770) ? '' : i % 4 ? tuft(x, y, '#6DBB83') : flower(x, y, ['#fff', '#FFE07A', '#FFC0DA'][i % 3]))}${sprinkle(12, 1210, 560, 260, 130, (x, y) => tuft(x, y, '#DDA27F'))}
      ${[[486, 300, .9, 1], [470, 474, 1, 1], [500, 516, .66, 1], [1186, 288, .8, 1], [1190, 560, .72, 1], [1052, 588, .95, 1], [230, 556, .85, 0], [256, 494, .7, 0], [548, 600, .55, 1], [806, 748, .8, 1], [1010, 760, .9, 0], [430, 760, .7, 0], [1560, 640, .95, 1], [1350, 246, .6, 0], [1452, 420, .55, 1], [1640, 520, 1.100, 0], [-150, 520, 1, 1], [-300, 470, 1.100, 0], [1820, 600, 1.200, 1], [130, 836, 1, 0], [700, 850, 1.100, 1], [1200, 850, 1.100, 0], [380, 880, 1.200, 1], [1500, 800, 1.100, 0], [950, 900, 1.300, 0], [1750, 830, 1.400, 1]].map(q => tree(q[0], q[1], q[2], q[3])).join('')}
      ${[[20, 470, .95], [-20, 490, 1.200], [280, 548, .8], [496, 250, .7], [1212, 250, .66], [1592, 560, 1.250], [1610, 600, 1], [1560, 742, 1.100], [1590, 330, 1.100], [1630, 300, .9], [-80, 440, 1.200], [-190, 420, 1.350], [-240, 540, 1.300], [-420, 480, 1.500], [1680, 420, 1.300], [1740, 480, 1.400], [1880, 420, 1.500], [1700, 700, 1.400], [-160, 330, 1.100], [-300, 310, 1.250], [-480, 340, 1.400], [1720, 290, 1.100], [1860, 300, 1.300], [250, 800, 1.100], [560, 830, 1.100], [860, 830, 1], [1060, 820, 1.200], [1360, 780, 1], [240, 850, 1.300], [1660, 860, 1.500]].sort((a, b) => a[1] - b[1]).map((q, i) => pine(q[0], q[1], q[2], i)).join('')}
    </svg><svg class="land fx" viewBox="-800 -500 3200 1800" aria-hidden="true">${tw.join('')}${steam(1478, 338, 0)}${steam(1500, 330, .9)}${steam(1522, 340, 1.700)}${steam(1182, 694, .5)}${[[640, 270, .9, 0], [806, 268, .7, .7], [900, 372, .8, 1.200], [676, 390, .7, .4], [1062, 330, .7, .9], [890, 540, .8, .2], [596, 470, .6, 1.400], [1010, 440, .6, .5]].slice(0, 6).map(q => glint(...q)).join('')}${Array.from({ length: 8 }, (_, i) => `<path class="petal" style="animation-delay:${-i * 1.300}s;animation-duration:${11 + i % 5 * 2}s" transform="translate(0 0)" d="M${380 + (i * 317) % 900} ${200 + (i * 131) % 330}q5 -6 9 0q-3 7 -9 0z" fill="#FFB7D0"/>`).join('')}</svg>`;   // 會動的獨立一層，不用每一格重畫整片風景
  };

  // ---------- 概念連線：自動挑一個不會穿過其他地點的彎度 ----------
  const P = id => D.spots[id], curve = (a, b, k) => { const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * k, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * k; return t => [lerp(lerp(a[0], mx, t), lerp(mx, b[0], t), t), lerp(lerp(a[1], my, t), lerp(my, b[1], t), t)]; };
  const route = (from, to) => {
    const a = P(from), b = P(to), others = Object.keys(D.spots).filter(k => k !== from && k !== to).map(P); let best = null;
    for (const k of [.08, -.08, .16, -.16, .26, -.26, .38, -.38, .5, -.5]) {
      const c = curve(a, b, k); let near = 1e9, out = 0;
      for (let i = 2; i < 39; i++) { const p = c(i / 40); others.forEach(o => { near = Math.min(near, Math.hypot(p[0] - o[0], (p[1] - o[1] - 12) * 1.100)); }); if (p[1] < 34 || p[1] > 785 || p[0] < 20 || p[0] > 1580) out++; }
      const cost = Math.max(0, 74 - near) * 8 + Math.abs(k) * 190 + out * 30; if (!best || cost < best.cost) best = { cost, c };
    }
    return best.c;
  };
  const ways = D.links.map(l => ({ a: l[0], b: l[2], c: route(l[0], l[2]) }));
  const clear = (p, o, r) => { const dx = p[0] - o[0], dy = p[1] - o[1]; return Math.hypot(dx, dy) > r && !(Math.abs(dx) < o[2].length * 9 + 14 && dy > 0 && dy < r + 18); };   // 線不壓到圖示和名稱
  const lineOf = w => { const A = P(w.a), B = P(w.b), q = []; for (let i = 0; i <= 60; i++) { const p = w.c(i / 60); if (clear(p, A, 40) && clear(p, B, 52)) q.push(p); } return q; };

  let here = null;                      // 水宮鳥目前的位置，離開首頁再回來還在原地

  /** 四種難度。to 是還沒開放時的說明 */
  const TIER = [['簡單', '一步一步看懂概念'], ['普通', '學測程度'], ['困難', '選修物理程度', '困難版會放選修物理的內容，還沒開放。先把普通版走完吧！'], ['煉獄', '挑戰自己', '煉獄版還在山的另一邊，還沒開放。']];

  WL.viewLake = (root, pick) => {
    const sv = store.get(), BL = WL.baseId; if (pick) sv.tier = BL(pick) === pick ? 1 : 2; const tier = sv.tier === 2 ? 2 : 1, sx = tier === 2 ? '2' : ''; if (pick) pick = BL(pick);
    const Ls = tier === 2 ? WL.lessons2 : WL.lessons, no = id => WL.lessons.findIndex(L => L.id === id) + 1, LV = id => WL.find(BL(id) + sx) || WL.find(BL(id)), ready = id => tier === 1 || !!WL.find(BL(id) + '2'), full = id => ready(id) && tier === 1 && WL.stars(LV(id)).every(Boolean), got = id => ready(id) && !!WL.stars(LV(id))[0], K = WL.COURSE;
    const nx = Ls.find(L => !WL.stars(L)[0]) || (tier === 1 && Ls.find(L => !full(L.id))) || null, begun = Object.values(store.get().levels).some(s => s.predict != null), bk = WL.backTo && WL.backTo(), n = Ls.filter(L => got(L.id)).length;
    const cta = bk ? { id: bk.id, href: `#level-${bk.id}-${bk.at}`, t: `走回去：${WL.spotName(bk.id)} 第 ${bk.at} 步` } : nx ? { id: BL(nx.id), href: `#home-${nx.id}`, t: `${begun ? '下一站' : '第一站'}：${WL.spotName(BL(nx.id))}` } : { id: null, href: '#vault', t: '前往火箭發射台' }; if (bk) cta.id = BL(bk.id);
    let ask = false; try { ask = !pick && WL.canFull && !WL.isFull() && !sessionStorage.getItem('gp_start'); } catch (e) {}      // 這個分頁第一次打開時，先問要不要全螢幕
    root.innerHTML = `<div class="lake"><h1 class="sr" tabindex="-1">${esc(K.lake.title)}</h1>
      <div class="world" style="width:${D.w}px;height:${D.h}px">${scenery()}
        <svg class="ways" viewBox="0 0 ${D.w} ${D.h}" aria-hidden="true">${ways.map((w, i) => { const q = lineOf(w); if (q.length < 2) return ''; const e = q[q.length - 1], r = q[Math.max(0, q.length - 4)], an = Math.atan2(e[1] - r[1], e[0] - r[0]) * 180 / Math.PI; return `<g data-i="${i}" class="${LV(w.a).ch === LV(w.b).ch ? '' : 'far'}" style="--c:${COL[LV(w.a).ch - 1]}"><path d="M${q.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L')}"/><path class="hd" transform="translate(${f1(e[0])} ${f1(e[1])}) rotate(${f1(an)})" d="M-3 -8L11 0L-3 8z"/></g>`; }).join('')}</svg>
        ${D.places.map((p, i) => `<button type="button" class="place" data-ch="${i}" style="left:${p.x}px;top:${p.y}px;--c:${COL[i]}" aria-label="第 ${i + 1} 章 ${p.n}：${esc(K.chapters[i])}"><i>${i + 1}</i><b>${p.n}</b><small>${esc(K.chapters[i])}</small></button>`).join('')}
        ${WL.lessons.map(L => { const s = P(L.id); return `<button type="button" class="spot ${ready(L.id) ? '' : 'soon'} ${full(L.id) ? 'full' : got(L.id) ? 'got' : ''} ${cta.id === L.id ? 'nx' : ''}" data-id="${L.id}" style="left:${s[0]}px;top:${s[1]}px;--c:${COL[L.ch - 1]}"><i><svg viewBox="0 0 48 48" aria-hidden="true">${D.glyph[L.id]}</svg></i><span>${esc(s[2])}</span></button>`; }).join('')}
        <a class="rk" href="#vault" style="left:${D.vault[0]}px;top:${D.vault[1]}px"><svg viewBox="0 0 60 96" aria-hidden="true"><path d="M30 4Q48 24 46 62H14Q12 24 30 4z" fill="#fff" stroke="#5B50B8" stroke-width="3"/><circle cx="30" cy="36" r="8" fill="#9CCBF2" stroke="#5B50B8" stroke-width="3"/><path d="M14 48L3 68L15 64M46 48L57 68L45 64M20 62h20l-4 9H24z" fill="#FF793F" stroke="#5B50B8" stroke-width="3" stroke-linejoin="round"/></svg><span>火箭發射台</span></a>
        <div class="bird"><i class="float"></i><div class="bd"></div>${begun ? '' : `<p class="tipl">${esc(K.lake.tip)}</p>`}</div></div>
      <div class="bar"><div class="who"><b>${esc(K.lake.title)}</b><span>${tier === 2 ? '普通版：' : ''}走過 ${n} / ${Ls.length} 個地方</span></div><a class="btn" href="${cta.href}" data-cta>${esc(cta.t)}${icon('next')}</a><button type="button" class="btn soft" data-all aria-pressed="false">${icon('share')}<span>概念地圖</span></button><a class="btn soft ico" href="#list" title="照順序的清單" aria-label="照順序的清單">${icon('list')}</a></div>
      <div class="tiers" role="radiogroup" aria-label="難度">${TIER.map((q, i) => `<button type="button" role="radio" data-t="${i + 1}" aria-checked="${tier === i + 1}" ${q[2] ? 'class="lk"' : ''} title="${q[1]}">${q[2] ? icon('lock') : ''}${q[0]}</button>`).join('')}</div>
      <div class="zoom"><button type="button" data-z="1.3" aria-label="放大">＋</button><button type="button" data-z=".77" aria-label="縮小">－</button></div>
      <aside class="card" hidden aria-live="polite"></aside>${ask ? `<div class="start"><div>${WL.bird('joy')}<h2>${esc(K.lake.title)}</h2><p>全螢幕看得最清楚，隨時可以離開。</p><button type="button" class="btn big" data-go="1">${icon('full')}全螢幕開始</button><button type="button" class="link" data-go="0">先不用全螢幕</button></div></div>` : ''}</div>`;
    const el = $('.lake', root), world = $('.world', root), card = $('.card', root), bird = $('.bird', root), bd = $('.bd', bird), water = $('#lkpath', root);
    let s = 1, ox = 0, oy = 0, fit = 1, W = 0, H = 0, raf = 0, cam = null, sel = null, walk = null, keys = {}, last = 0, face = '', dead = false;

    // ---------- 鏡頭 ----------
    const wide = () => W >= 900, room = () => card.hidden ? 0 : card.offsetHeight + (wide() ? 24 : 0);
    /** 地圖能移動的範圍 [左右最小, 最大, 上下最小, 最大]；說明卡打開時多讓一點，選到的地方才不會被蓋住 */
    const range = () => {
      const vw = D.w * s, vh = D.h * s, h = H - pad(), q = room(), x = (W - vw) / 2; let y0 = Math.min(0, h - vh), y1 = 0; if (vh <= h) y0 = y1 = (h - vh) / 2; if (q) y0 = Math.min(y0, H - q - vh);
      return vw <= W ? [x, x, y0, y1] : [W - vw, 0, y0, y1];
    };
    const hold = p => { const r = range(); return [Math.min(r[1], Math.max(r[0], p[0])), Math.min(r[3], Math.max(r[2], p[1]))]; };
    const pad = () => wide() ? 76 : 0;      // 桌機底部列佔的高度，地圖不會被它蓋住
    const paint = () => { if (!cam) [ox, oy] = hold([ox, oy]); world.style.setProperty('--ls', Math.min(1.450, Math.max(1, .9 / s)).toFixed(3)); world.style.transform = `translate(${f1(ox)}px,${f1(oy)}px) scale(${s.toFixed(4)})`; };
    const size = () => { const r = el.getBoundingClientRect(), first = !W; if (!r.width) return; const mid = [(W / 2 - ox) / s, (H / 2 - oy) / s]; W = r.width; H = r.height; fit = Math.max(wide() ? .58 : .68, Math.min(W / D.w, (H - pad()) / D.h)); const keep = !first && Math.abs(s - fit) > .001 && s > fit; if (!keep) s = fit; if (first) look(here, true); else { ox = W / 2 - mid[0] * s; oy = H / 2 - mid[1] * s; paint(); } };
    /** 把世界座標 p 帶到畫面中間（說明卡沒蓋到的那一塊） */
    const look = (p, now) => { const cx = W / 2, cy = (H - room()) / 2, to = hold([cx - p[0] * s, cy - p[1] * s]); if (now || WL.reduced()) { [ox, oy] = to; cam = null; paint(); } else cam = to; };
    // 縮放停下來後，讓瀏覽器用新的大小重畫一次，字才不會糊
    let ct = 0; const crisp = () => { clearTimeout(ct); ct = setTimeout(() => { el.classList.add('crisp'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('crisp'))); }, 180); };
    const zoom = (k, x, y) => { const z = Math.min(1.900, Math.max(Math.min(fit, Math.max(.5, W / D.w)), s * k)), wx = (x - ox) / s, wy = (y - oy) / s; s = z; ox = x - wx * s; oy = y - wy * s; cam = null; paint(); crisp(); };

    // ---------- 水宮鳥 ----------
    const wet = p => { try { const q = water.ownerSVGElement.createSVGPoint(); q.x = p[0]; q.y = p[1]; return water.isPointInFill(q) && !Object.values(D.spots).some(k => Math.hypot(k[0] - p[0], (k[1] + 34 - p[1]) * 2) < 60); } catch (e) { return false; } };
    const mood = m => { if (face !== m) { face = m; bd.innerHTML = WL.bird(m); } };
    const put = (p, hop) => { here = p; bird.style.transform = `translate(${f1(p[0])}px,${f1(p[1])}px)`; bd.style.transform = `translateY(${f1(-(hop || 0))}px)`; bird.classList.toggle('swim', wet(p)); };
    const stand = id => { const q = P(id); return [q[0] - 60, q[1] + 30]; };
    const go = (to, via, end) => { const from = here, d = Math.hypot(to[0] - from[0], to[1] - from[1]); if (d < 4 || WL.reduced()) { put(to); if (end) end(); return; } walk = { f: via || (t => [lerp(from[0], to[0], t), lerp(from[1], to[1], t)]), from, to, t: 0, d: Math.min(1.700, Math.max(.4, d / 520)), end }; mood('joy'); };
    const splash = p => { const r = document.createElement('i'); r.className = 'rip'; r.style.left = p[0] + 'px'; r.style.top = p[1] + 'px'; world.appendChild(r); setTimeout(() => r.remove(), 1300); };

    // ---------- 說明卡與連線 ----------
    const mark = () => {
      const pre = sel ? WL.before(sel).map(q => q.id) : [], aft = sel ? WL.next(sel).map(q => q.id) : [];
      el.classList.toggle('focus', !!sel); $$('.spot', root).forEach(b => { const i = b.dataset.id; b.classList.toggle('on', i === sel); b.classList.toggle('pre', pre.includes(i)); b.classList.toggle('aft', aft.includes(i)); });
      $$('.ways g', root).forEach(g => { const w = ways[g.dataset.i]; g.classList.toggle('pre', w.b === sel); g.classList.toggle('aft', w.a === sel); });
    };
    const close = () => { sel = null; card.hidden = true; el.classList.remove('carded'); mark(); if (WL.reduced()) paint(); else cam = hold([ox, oy]); };
    const open = (id, quiet) => {
      if (BL(id) !== id) id = BL(id); const lid = id + (ready(id) ? sx : ''), L = LV(id), old = sel, p = P(id), st = store.level(lid), learned = got(id); sel = id;
      // 只給一個主要按鈕，最多再加一句建議：還沒學的看有沒有漏掉前面的，學過的指出下一個地方
      const lack = learned ? null : tier === 2 && ready(id) && !WL.stars(WL.find(id))[0] ? { id, easy: 1 } : WL.before(id).find(q => !got(q.id)), then = learned && WL.next(id).find(q => !got(q.id) && ready(q.id));
      const main = learned && then ? `<button type="button" class="btn big" data-to="${then.id}">接著去${esc(WL.spotName(BL(then.id)))}${icon('next')}</button>` : `<a class="btn big" href="#level-${lid}">${learned ? '再走一次' : st.predict != null ? '繼續學' : '進去學'}${icon('next')}</a>`;
      const sub = learned && then ? `<a class="link" href="#level-${lid}">再走一次</a>` : !ready(id) ? '<p>這裡的普通版還在準備，先走簡單版。</p>' : lack && lack.easy ? `<p>第一次來？<a class="link" href="#level-${id}">先走簡單版</a></p>` : lack ? `<p>還沒學過${esc(WL.spotName(lack.id))}？<button type="button" class="link" data-to="${lack.id}">先去那裡</button></p>` : '';
      card.hidden = false; el.classList.add('carded');
      card.innerHTML = `${WL.bird(learned ? 'joy' : 'teach')}<div class="cb"><p class="cn">${tier === 2 ? '<b class="tier">' + (ready(id) ? '普通版' : '簡單版') + '</b>' : ''}第 ${no(id)} 關・${esc(WL.spotName(id))}</p><h2>${esc(L.question)}</h2>${sub ? `<div class="cs">${sub}</div>` : ''}</div>${main}<button type="button" class="cx" aria-label="關閉">${icon('x')}</button>`;
      $('.cx', card).onclick = () => { close(); const b = $(`.spot[data-id="${id}"]`, root); if (b) b.focus({ preventScroll: true }); };
      $$('[data-to]', card).forEach(b => { b.onclick = () => open(b.dataset.to); });
      mark(); el.classList.add('used');
      // 兩地之間有概念連線，就沿著那條路走
      const w = old && ways.find(q => (q.a === old && q.b === id) || (q.b === old && q.a === id)), to = stand(id), from = here;
      const via = w && ((t) => { const u = w.a === old ? t : 1 - t, q = w.c(u); return [q[0] - 60 * (1 - Math.sin(Math.PI * t) * .7), q[1] + 30 * (1 - Math.sin(Math.PI * t) * .6)]; }), near = via && Math.hypot(via(0)[0] - from[0], via(0)[1] - from[1]) < 60;
      if (quiet) { put(to); mood('teach'); look(p, true); } else { go(to, near ? via : null, () => mood('teach')); look(p); }
      if (history.replaceState && location.hash !== '#home-' + lid) history.replaceState(null, '', '#home-' + lid);
    };

    // ---------- 操作 ----------
    const ptr = new Map(); let drag = null, pin = 0;
    const local = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', e => { if (e.target.closest('.card,.bar,.zoom,.tiers,.start')) return; ptr.set(e.pointerId, local(e)); if (ptr.size === 1) drag = { p: local(e), ox, oy, moved: false, on: e.target.closest('button,a') }; else { const q = [...ptr.values()]; pin = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (drag) drag.moved = true; } });
    const move = e => {
      if (!ptr.has(e.pointerId)) return; const p = local(e); ptr.set(e.pointerId, p);
      if (ptr.size === 2) { const q = [...ptr.values()], d = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (pin) zoom(d / pin, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2); pin = d; return; }
      if (!drag) return; const dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]; if (!drag.moved && Math.hypot(dx, dy) < 7) return; drag.moved = true; el.classList.add('drag'); cam = null; ox = drag.ox + dx; oy = drag.oy + dy; paint();
    };
    const up = e => {
      if (!ptr.delete(e.pointerId)) return; el.classList.remove('drag'); if (ptr.size) { drag = null; return; }
      const d = drag; drag = null; if (!d || e.type === 'pointercancel') return; if (d.moved) { el.dataset.dragged = 1; setTimeout(() => { delete el.dataset.dragged; }, 60); return; }
      if (d.on) return; const p = local(e), w = [Math.min(D.w - 20, Math.max(20, (p[0] - ox) / s)), Math.min(D.h - 6, Math.max(70, (p[1] - oy) / s))];
      if (sel) close(); el.classList.add('used'); go(w, null, () => { mood(wet(w) ? 'wow' : 'happy'); if (wet(w)) splash(w); }); if (wet(w)) splash(w);
    };
    el.addEventListener('scroll', () => { el.scrollLeft = el.scrollTop = 0; });      // 地圖只靠鏡頭移動，不讓瀏覽器自己捲
    el.addEventListener('focusin', e => { const b = e.target.closest('.spot'); if (b && b.matches(':focus-visible') && b.dataset.id !== sel) look(P(b.dataset.id)); });
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    el.addEventListener('click', e => { if (el.dataset.dragged && !e.target.closest('.card,.bar,.zoom,.tiers,.start')) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener('wheel', e => { if (e.target.closest('.card')) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .0014), ...local(e)); }, { passive: false });
    $$('.spot', root).forEach(b => { b.onclick = () => open(b.dataset.id); });
    $$('.place', root).forEach(b => { b.onclick = () => { const c = +b.dataset.ch, first = WL.lessons.find(L => L.ch === c + 1 && !got(L.id)) || WL.lessons.find(L => L.ch === c + 1); open(first.id); }; });
    $$('[data-t]', root).forEach(b => { b.onclick = () => { const i = +b.dataset.t; if (TIER[i - 1][2]) return WL.toast(TIER[i - 1][2]); if (i === tier) return; store.get().tier = i; store.save(); if (location.hash.length > 5 && location.hash !== '#home') location.hash = 'home'; else dispatchEvent(new Event('hashchange')); }; });
    $$('[data-z]', root).forEach(b => { b.onclick = () => zoom(+b.dataset.z, W / 2, H / 2); });
    $('[data-cta]', root).onclick = e => { if (cta.href.startsWith('#home-')) { e.preventDefault(); open(cta.id); } };
    const all = $('[data-all]', root); all.onclick = () => { const v = !el.classList.contains('all'); el.classList.toggle('all', v); all.setAttribute('aria-pressed', v); el.classList.add('used'); if (v && sel) close(); if (v) { s = Math.min(fit, Math.max(.5, W / D.w)); look(W / D.w < .5 ? here : [D.w / 2, D.h / 2], true); } else { s = fit; look(here, true); } crisp(); };
    const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const kd = e => { if (e.target.closest && e.target.closest('dialog,input,.card')) { if (e.key === 'Escape' && sel) close(); return; } if (DIR[e.key]) { e.preventDefault(); keys[e.key] = 1; walk = null; el.classList.add('used'); if (sel) close(); mood('joy'); } else if (e.key === 'Escape' && sel) close(); };
    const ku = e => { if (!DIR[e.key]) return; delete keys[e.key]; if (Object.keys(keys).length) return; const id = Object.keys(D.spots).find(k => Math.hypot(P(k)[0] - here[0] - 10, P(k)[1] - here[1] + 14) < 66); id ? open(id) : mood('happy'); };
    addEventListener('keydown', kd); addEventListener('keyup', ku); const blur = () => { keys = {}; }; addEventListener('blur', blur);

    const tick = t => {
      if (dead) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (cam) { const k = 1 - Math.exp(-dt * 6); ox += (cam[0] - ox) * k; oy += (cam[1] - oy) * k; if (Math.hypot(cam[0] - ox, cam[1] - oy) < .6) { [ox, oy] = cam; cam = null; } paint(); }
      const ks = Object.keys(keys); if (ks.length) { let dx = 0, dy = 0; ks.forEach(k => { dx += DIR[k][0]; dy += DIR[k][1]; }); const m = Math.hypot(dx, dy) || 1, p = [Math.min(D.w - 20, Math.max(20, here[0] + dx / m * 300 * dt)), Math.min(D.h - 6, Math.max(70, here[1] + dy / m * 300 * dt))]; put(p, Math.abs(Math.sin(t / 90)) * 9); look(p); return; }
      if (walk) { walk.t = Math.min(1, walk.t + dt / walk.d); const u = walk.t, e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, q = walk.f(e), z = Math.min(1, e * 5), p = [lerp(walk.from[0], q[0], z), lerp(walk.from[1], q[1], z)]; put(p, wet(p) ? 0 : Math.abs(Math.sin(u * walk.d * 11)) * 11); if (walk.t >= 1) { const w = walk; walk = null; put(w.to); if (w.end) w.end(); } }
    };
    $$('[data-go]', root).forEach(b => { b.onclick = () => { try { sessionStorage.setItem('gp_start', '1'); } catch (e) {} if (b.dataset.go === '1') WL.fullPage(); $('.start', root).remove(); }; });
    if (!here) here = stand(cta.id || 'scale');
    const ob = new ResizeObserver(size); mood('happy'); put(here); size(); ob.observe(el);
    if (pick && P(pick)) open(pick, true); mark(); raf = requestAnimationFrame(tick);
    return () => { dead = true; cancelAnimationFrame(raf); ob.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur); };
  };
})();
;
/* js/teach/ch1.js */
/*
 * 第 1 章 測量與單位：逐步教學。一個物件就是一步，一步只教一件事；欄位說明見 wave-lab/js/teach.js。
 * ex 是「帶你解題」：stem 對應題庫的應用題，lines 把解法拆成一行一問。
 */
(function () {
  const near = (a, b, e) => Math.abs(a - b) < (e || .001);
  Object.assign(WL.teach = WL.teach || {}, {
    // ───────── scale ─────────
    scale: { added: 7, sheet: 1, end: { mode: 'sum' }, steps: [
      { sec: '放大和縮小', t: '縮小到看見細胞', say: '虛線框現在寬 1 公尺，跟水宮鳥差不多大。次方每減 1，框就縮小 10 倍。', set: { mode: 'zoom', n: 0 }, see: [], ctl: ['n'],
        do: { text: '把框縮到 10⁻⁵ 公尺，看看有什麼。', test: l => l.p.n === -5 && l.z() === -5, tip: '把滑桿往左拉，經過硬幣再往下。' }, after: ['name'], got: '這是細胞。10⁻⁵ 公尺就是 0.00001 公尺。' },
      { t: '繼續縮小', say: '比細胞更小的還有什麼？', keep: true, set: { n: -5 }, see: ['name', 'nR'], ctl: ['n'],
        rec: { id: 's1', cols: ['框的寬度', '看到什麼'], rows: [[-10, '原子'], [-15, '原子核']].map(([n, w]) => ({ name: `把次方調到 ${n}`, test: l => l.p.n === n && l.z() === n, vals: l => ['10' + WL.sup(n) + ' m', l.near()[1]], def: ['10' + WL.sup(n) + ' m', w] })) }, got: '原子大約 10⁻¹⁰ 公尺，原子核大約 10⁻¹⁵ 公尺。', note: '原子直徑約 $10^{-10}$ m，原子核約 $10^{-15}$ m。' },
      { key: 'ratio', t: '原子核有多小？', say: '次方差 1，大小就差 10 倍。從 10⁻¹⁰ 走到 10⁻¹⁵，要除以 10 除幾次？數一數下面的箭頭。', keep: true, set: { mode: 'cmp' }, see: [], ctl: [],
        ask: { q: '原子是原子核的幾倍大？', opts: [['5 倍', '5 是箭頭的個數。每一個箭頭都是 10 倍，要 10 × 10 × 10 × 10 × 10。'], ['50 倍', '不是 10 × 5。每一個箭頭都要再乘一次 10，連乘 5 次。'], ['100000 倍']], ans: 2 }, after: ['done'], got: '10⁵ 倍！如果原子像 100 公尺的操場，原子核只有 1 毫米，像一粒小珠子。' },
      { t: '往外放大', say: '反過來，次方變大就是看更大的東西。', set: { mode: 'zoom', n: 0 }, see: ['name'], ctl: ['n'],
        do: { text: '把框放大到 10⁷ 公尺。', test: l => l.p.n === 7 && l.z() === 7, tip: '往右拉到 7。' }, got: '地球大約 10⁷ 公尺。用次方來寫，不用數一堆 0。', note: '次方差 1，大小就差 10 倍。' },
      { sec: '數量級', t: '比較靠近哪一邊？', say: '有時候只要知道「大概是 10 的幾次方」，這叫數量級。這把尺從 1 × 10⁸ 到 10 × 10⁸（就是 10⁹），橘點是 2 × 10⁸。', set: { mode: 'order', a: 2 }, see: [], ctl: [],
        ask: { q: '2 × 10⁸ 比較靠近哪一端？', opts: [['10⁸'], ['10⁹', '看橘點的位置，離左邊近還是右邊近？']], ans: 0 }, after: ['side'], got: '離左邊近，所以數量級是 10⁸。' },
      { key: 'mid', t: '找出分界點', say: '這把尺比的是「倍數」，1 到 2 是 2 倍，2 到 4 也是 2 倍，所以一樣長。正中間不是 5。', keep: true, set: { a: 2 }, see: ['side'], ctl: ['a'],
        do: { text: '慢慢加大數字，找到剛變成「靠近 10⁹」的地方。', test: l => l.p.a >= 3.2 && l.p.a <= 3.5, tip: '從 2 慢慢往右拉，看上面的牌子什麼時候變。' }, after: ['mid'], got: '分界是 3.16，也就是 √10。因為 3.16 × 3.16 = 10，剛好在兩端的正中間。', note: '數量級：前面的數字 ≥ 3.16 就進位。' },
      { t: '4.5 × 10⁸ 呢？', say: '用剛找到的分界來判斷。', keep: true, set: { a: 4.5 }, see: ['mid'], ctl: [],
        ask: { q: '4.5 × 10⁸ 的數量級是？', opts: [['10⁸，因為 4.5 小於 5', '分界不是 5，是 3.16。'], ['10⁹']], ans: 1 }, after: ['side'], got: '4.5 比 3.16 大，要進位，數量級是 10⁹。' },
      { sec: '基本單位', key: 'base', t: '七個基本單位', say: '全世界共用的 SI 單位制，只有七個基本單位。其他單位都是用它們組出來的。', set: { mode: 'unit' }, see: [], ctl: [],
        ask: { q: '下面哪一個「不是」基本單位？', opts: [['公斤 kg', '在上面的卡片裡找找看，第二張。'], ['牛頓 N'], ['安培 A', '在上面的卡片裡找找看，第四張。']], ans: 1 }, got: '牛頓不在裡面，它是組出來的，叫導出單位。庫侖、焦耳、伏特也都是導出單位。', note: '七個基本單位：m、kg、s、A、K、mol、cd。' },
      { key: 'si', t: '公斤怎麼定義？', say: '以前的 1 公斤，是存放在巴黎的一塊金屬。可是金屬會磨損、會變。', keep: true, see: ['kg'], ctl: [],
        ask: { q: '2019 年以後，公斤改用什麼來定義？', opts: [['換一塊更硬的金屬', '不管多硬，東西都可能改變。要用永遠不變的東西。'], ['一個固定不變的物理常數']], ans: 1 }, after: ['h'], got: '改用普朗克常數 h 來定義（第 6 章會學到它）。常數不會變，在哪裡量都一樣。其他基本單位現在也都改用不會變的常數來定義。', note: '公斤現在用普朗克常數 h 定義。' },
      { sec: '前綴詞', key: 'prefix', t: '單位前面的小字母', say: '公里 km 前面的 k 叫「前綴詞」，代表 1000 倍。有了它，就不用寫一長串 0。', set: { mode: 'pre', pf: 0 }, see: [], ctl: ['pf'],
        do: { text: '把滑桿拉到 k，看 1 km 是幾公尺。', test: l => l.p.pf === 3, tip: '往右拉一格。' }, got: 'k 就是 10³，所以 1 km = 1000 m。' },
      { t: '往小的方向走', say: '東西很小的時候，換用代表「幾分之一」的前綴詞。', keep: true, set: { pf: 0 }, see: [], ctl: ['pf'],
        rec: { id: 's2', cols: ['前綴詞', '代表'], rows: [[-3, 'm（毫）'], [-6, 'μ（微）'], [-9, 'n（奈）']].map(([v, w]) => ({ name: `拉到 ${w}`, test: l => l.p.pf === v, vals: () => [w, '10' + WL.sup(v)], def: [w, '10' + WL.sup(v)] })) }, got: '注意 mm 這種寫法：前面的 m 是「毫」，後面的 m 才是「公尺」。' },
      { t: '找出規律', say: '看表格的次方：−3、−6、−9。', tab: 's2', keep: true, set: { pf: 0 }, see: [], ctl: [],
        ask: { q: '在這座階梯上，往上走一階會變成幾倍？', opts: [['3 倍', '是「次方」多 3，也就是多乘三次 10。'], ['1000 倍'], ['10 倍', '次方多 1 才是 10 倍。這裡一次多 3。']], ans: 1 }, after: ['step'], got: '每一階都差 1000 倍。k 再往上是 M（10⁶）和 G（10⁹）。', note: '前綴詞每一階差 1000 倍：n、μ、m、k、M、G。' },
      { key: 'conv', t: '換算成公尺', say: '有一種綠光的波長是 500 nm。換成公尺是多少？', keep: true, set: { pf: -9 }, see: [], ctl: [],
        build: [
          { q: 'n 代表多少？', opts: [['$10^{-9}$'], ['$10^{-6}$', '那是 μ。看畫面上亮起來的那一階。']], ans: 0, add: 'n = $10^{-9}$' },
          { q: '把 n 換成 10 的次方：', opts: [['$500 \\times 10^{-9}$ m'], ['$500 \\div 10^{-9}$ m', '前綴詞是「乘上去」的倍數。']], ans: 0, add: '500 nm = $500 \\times 10^{-9}$ m' },
          { q: '500 就是 $5 \\times 10^{2}$，合起來是？', opts: [['$5 \\times 10^{-11}$ m', '2 和 −9 要相加：2 + (−9) 是多少？'], ['$5 \\times 10^{-7}$ m']], ans: 1, add: '500 nm = $5 \\times 10^{-7}$ m' }],
        got: '換算只要一招：看到前綴詞，就換成 10 的次方。', note: '換算單位：把前綴詞換成 10 的次方，例如 500 nm = $5 \\times 10^{-7}$ m。' },
      { sec: '導出單位', key: 'dim', t: '拆開牛頓', say: '國中學過：力 F = 質量 m × 加速度 a。用它來拆。橘色的三張就是要用到的單位。', set: { mode: 'unit' }, see: ['hot'], ctl: [],
        build: [
          { q: '質量 m 的單位是？', opts: [['kg'], ['m', '小心，斜體的 m 是質量，單位的 m 是公尺。']], ans: 0, add: 'm → kg' },
          { q: '加速度 a 的單位是？', opts: [['m/s', '那是速度。加速度是每秒的速度變化，還要再除一次秒。'], ['$\\mathrm{m/s^2}$']], ans: 1, add: 'a → $\\mathrm{m/s^2}$' },
          { q: '乘起來，牛頓等於？', opts: [['$\\mathrm{kg·m/s^2}$'], ['$\\mathrm{kg·m·s}$', '秒是在分母。']], ans: 0, add: '1 N = 1 $\\mathrm{kg·m/s^2}$' }],
        after: ['der'], got: '任何正確的公式，左右兩邊的單位一定一樣。用這招可以檢查公式有沒有寫錯。', note: '公式兩邊的單位一定相同，可以用來檢查對錯。' },
      { key: 'chain', t: '焦耳和瓦特', say: '組好的牛頓還能繼續用。功 = 力 × 距離，單位是焦耳（J）。功率 = 功 ÷ 時間，單位是瓦特（W）。', set: { mode: 'tree' }, see: [], ctl: [],
        build: [
          { q: '功 = 力 × 距離，所以 1 J 等於？', opts: [['1 N·m'], ['1 N/m', '是力「乘」距離。']], ans: 0, add: 'J = N·m' },
          { q: 'N 是 $\\mathrm{kg·m/s^2}$，再乘一個 m：', opts: [['$\\mathrm{kg·m/s^2}$', '還要再多乘一個 m。'], ['$\\mathrm{kg·m^2/s^2}$']], ans: 1, add: 'J = $\\mathrm{kg·m^2/s^2}$' },
          { q: '功率要再除以時間，所以 1 W 等於？', opts: [['$\\mathrm{kg·m^2/s^3}$'], ['$\\mathrm{kg·m^2/s}$', '分母原本有 s²，再除一個 s，是多一個還是少一個？']], ans: 0, add: 'W = J/s = $\\mathrm{kg·m^2/s^3}$' }],
        after: ['jw'], got: '不管多複雜的單位，照著公式一步一步拆，最後都是那七個基本單位。', note: '導出單位照公式拆：N = kg·m/s²、J = N·m、W = J/s。' },
      { key: 'elec', t: '庫侖是基本單位嗎？', say: '電量 = 電流 × 時間。電流的單位是安培（A），時間是秒（s）。', keep: true, see: ['jw', 'elq'], ctl: [],
        ask: { q: '電量的單位「庫侖（C）」等於什麼？', opts: [['它是基本單位，不能再拆', '七個基本單位是 m、kg、s、A、K、mol、cd，裡面有 C 嗎？'], ['A/s', '是電流「乘」時間。'], ['A·s']], ans: 2 }, after: ['el'], got: '基本單位是安培，不是庫侖！這是大考最愛設的陷阱。電壓的伏特（V = J/C）也是導出單位。', note: '庫侖 C = A·s，是導出單位；安培 A 才是基本單位。' },
      { sec: '總整理', key: 'sum', t: '單位一次看完', say: '基本單位像七塊積木，導出單位是用積木組出來的，前綴詞是在前面加上倍數。', set: { mode: 'sum' }, see: [], ctl: [],
        ask: { q: '下面哪一組「全部」都是基本單位？', opts: [['m、s、N', '看右邊那一欄，牛頓是組出來的。'], ['kg、A、K'], ['C、mol、cd', '看右邊那一欄，庫侖是組出來的。']], ans: 1 }, got: '答對了！記住左邊七個，其他的都拆得開。小提醒：公斤 kg 雖然有 k，它本身就是基本單位。' },
    ], ex: { stem: '萬有引力常數 $G$ 出現在', title: '用單位拆開 G', set: { mode: 'unit' }, see: ['hot', 'der'], lines: [
      { q: '這個公式第 2 章才會學，現在只要會拆單位：F 是力、M 和 m 是質量、r 是距離。先把 G 單獨留在一邊：', opts: [['$G=\\frac{Fr^2}{Mm}$'], ['$G=\\frac{Mm}{Fr^2}$', '$F=G\\frac{Mm}{r^2}$ 兩邊同乘 $r^2$、再除以 $Mm$。']], ans: 0, add: '$G=\\frac{Fr^2}{Mm}$' },
      { q: 'F 的單位是 kg·m/s²，乘上 $r^2$ 的 m²，得到？', opts: [['$\\mathrm{kg·m^3/s^2}$'], ['$\\mathrm{kg·m^2/s^2}$', 'm × m² 是幾次方？']], ans: 0, add: '分子：$\\mathrm{kg·m^3/s^2}$' },
      { q: '再除以兩個質量的 kg²：', opts: [['$\\mathrm{m^3/s^2}$', '分子一個 kg，分母兩個 kg，還剩一個在分母。'], ['$\\mathrm{m^3/(kg·s^2)}$']], ans: 1, add: 'G 的單位：m³·kg⁻¹·s⁻²' }] } },
  });
})();
;
/* js/teach/ch2.js */
/*
 * 第 2 章 物質的組成與交互作用：逐步教學。一個物件就是一步，一步只教一件事；欄位說明見 wave-lab/js/teach.js。
 * ex 是「帶你解題」：stem 對應題庫的應用題，lines 把解法拆成一行一問。
 */
(function () {
  const near = (a, b, e) => Math.abs(a - b) < (e || .001);
  Object.assign(WL.teach = WL.teach || {}, {
    // ───────── atom ─────────
    atom: { steps: [
      { sec: '發現電子', t: '會轉彎的射線', say: '把金屬（陰極）加上高電壓，會射出一種看不見的射線，叫陰極射線。它通過兩塊板子中間，上面帶正電、下面帶負電。', set: { mode: 'tube', plate: 1, mat: 'cu' }, see: [], ctl: ['plate'],
        ask: { q: '射線往正電那邊彎，代表它帶什麼電？', opts: [['正電', '同性相斥。帶正電的話，會被正電板推開。'], ['負電'], ['不帶電', '不帶電就不會轉彎了。試試把板子改成不帶電。']], ans: 1 }, after: ['neg'], got: '異性相吸，所以它是帶負電的小粒子。' },
      { t: '換別的金屬', say: '會不會只有銅才有這種粒子？', keep: true, set: { plate: 1, mat: 'cu' }, see: ['neg'], ctl: ['mat'],
        do: { text: '把陰極換成鐵，看射線彎的程度。', test: l => l.p.mat === 'fe', tip: '按「陰極用的金屬」裡的鐵。' }, got: '彎得一模一樣！表示每一種金屬放出來的都是同一種粒子。' },
      { key: 'elec', t: '每種原子都有', say: '換了三種金屬，得到的都是同一種帶負電的粒子。', keep: true, set: { mat: 'fe' }, see: ['neg'], ctl: ['mat'],
        ask: { q: '這告訴我們什麼？', opts: [['這種粒子是所有原子都有的零件'], ['這種粒子只存在金屬的表面', '如果只是表面的東西，不同金屬應該會不一樣。']], ans: 0 }, got: '它就是電子。科學家還量了它「電量和質量的比」（叫荷質比），不管用哪一種金屬都一樣。所以原子不是最小的，裡面還有東西！', note: '陰極射線是電子：帶負電，所有原子都有。' },
      { sec: '發現原子核', t: '第一種猜想', say: '電子是負的，但原子不帶電，所以一定有正電。當時的人猜：正電像果凍一樣平均散開，電子卡在裡面。拿 α 粒子（帶正電、很重、跑得很快的小粒子）去打打看。', set: { mode: 'shot', model: 'cake' }, see: ['cnt'], ctl: [], wait: { text: '等 8 顆 α 粒子穿過去，再看右邊的計數。', test: l => l.pass() + l.back() >= 8 },
        ask: { q: '如果正電平均散開，α 粒子會？', opts: [['幾乎都直直穿過去'], ['很多都彈回來', '看右邊的計數，有彈回來的嗎？']], ans: 0 }, got: '正電太分散，推不動高速的 α 粒子。這是「猜想」的結果。' },
      { t: '真正的實驗結果', say: '1911 年前後，拉塞福的團隊真的去打一片很薄的金箔。結果是這樣：', set: { mode: 'shot', model: 'core' }, see: ['cnt'], ctl: [],
        do: { text: '盯著右邊的計數，等到有粒子彈回來。', test: l => l.back() >= 2, tip: '等幾秒就好，大部分會穿過去，偶爾會彈回來。' }, got: '大部分穿過去，但有極少數竟然彈回來了！拉塞福嚇一大跳。（真正的實驗大約幾千顆才彈回一顆，這裡加快了。）' },
      { key: 'empty', t: '為什麼大部分穿得過？', say: '先看多數的情況。', keep: true, set: { model: 'core' }, see: ['cnt'], ctl: [],
        ask: { q: '大部分粒子直直穿過去，代表原子裡面？', opts: [['塞得滿滿的', '塞滿的話，粒子會一直撞到東西。'], ['大部分是空的']], ans: 1 }, got: '原子裡幾乎都是空的。' },
      { key: 'core', t: '為什麼有的會彈回來？', say: '再看少數的情況。α 粒子帶正電，而且又重又快。', keep: true, set: { model: 'core' }, see: ['cnt'], ctl: [],
        ask: { q: '能把它彈回來的東西，應該是？', opts: [['帶正電、很小、很重'], ['帶負電的電子', '電子太輕了，擋不住，而且正負會相吸。'], ['散開的正電', '剛才試過，散開的正電推不動它。']], ans: 0 }, after: ['core', 'lbl'], got: '正電和幾乎所有的質量，都擠在中心的一小點：原子核。', note: '拉塞福：原子大部分是空的，正電和質量集中在很小的原子核。' },
      { sec: '再往裡面看', t: '原子核裡有什麼？', say: '一層一層放大。', set: { mode: 'layer', lv: 0 }, see: ['lbl'], ctl: ['lv'],
        do: { text: '放大到看見原子核裡面。', test: l => l.p.lv === 2, tip: '把「放大的層次」往右拉兩格。' }, got: '原子核由帶正電的質子和不帶電的中子組成。' },
      { key: 'quark', t: '還能再拆嗎？', say: '質子和中子裡面，還有更小的東西。', keep: true, set: { lv: 2 }, see: ['quark', 'lbl'], ctl: ['lv'],
        do: { text: '再放大一層。', test: l => l.p.lv === 3, tip: '再往右拉一格。' }, got: '質子和中子各由三個夸克組成。電子裡面沒有發現更小的零件，它屬於另一家，叫「輕子」。電子和夸克都是基本粒子。', note: '物質 → 原子 → 原子核＋電子 → 質子、中子 → 夸克。電子和夸克是基本粒子。' },
    ], ex: { stem: '陰極射線通過一對平行帶電板時', title: '從證據推出結論', set: { mode: 'tube', plate: 1, mat: 'al' }, see: ['neg'], lines: [
      { q: '第一個證據：射線往正電板偏。所以粒子帶？', opts: [['正電', '往正電板靠近，是相吸。'], ['負電']], ans: 1, add: '往正電板偏 → 帶負電' },
      { q: '第二個證據：換了金屬，結果一樣。所以？', opts: [['這種粒子只在某一種金屬裡', '那換金屬結果就會不同。'], ['各種原子都有這種粒子']], ans: 1, add: '換金屬都一樣 → 所有原子都有' }] } },

    // ───────── forces ─────────
    forces: { steps: [
      { sec: '把原子核黏住的力', t: '原子核的難題', say: '原子核裡有很多質子，全部都帶正電，而且擠得非常近。', set: { mode: 'nuc', strong: true }, see: ['lbl'], ctl: [],
        ask: { q: '只考慮靜電力的話，這些質子應該會？', opts: [['互相吸引', '都是正電，同性相斥。'], ['互相推開、飛散']], ans: 1 }, got: '照理說應該會炸開才對。可是原子核卻好好的，為什麼？' },
      { t: '關掉一種力', say: '原子核裡還有另一種力。關掉它看看。', keep: true, set: { strong: true }, see: ['lbl'], ctl: ['strong'],
        do: { text: '把「強力」關掉。', test: l => l.blown() > 1.5, tip: '按一下開關，等質子飛開。' }, got: '質子馬上飛散！原來有一種更強的力把它們抓在一起，叫做強力。', note: '強力把質子和中子黏在原子核裡。' },
      { key: 'range', t: '強力管多遠？', say: '現在只看兩個質子。橘色是靜電力，紫色是強力。', set: { mode: 'pair', r: 6 }, see: ['el', 'st'], ctl: ['r'],
        do: { text: '慢慢把兩個質子拉近，直到強力出現。', test: l => l.p.r <= 2, tip: '把距離往左拉到 2 以下。' }, after: ['res'], got: '距離要小於大約 2 × 10⁻¹⁵ 公尺，強力才會出現，而且一出現就贏過靜電力。' },
      { t: '離開一點點就沒了', say: '再把它們拉開到 3，紫色箭頭就不見了。', keep: true, set: { r: 3 }, see: ['el', 'st', 'res'], ctl: ['r'],
        ask: { q: '強力是哪一種力？', opts: [['作用範圍很短，只在原子核大小內有效'], ['作用範圍無限遠', '距離 3 的時候，紫色箭頭還在嗎？']], ans: 0 }, got: '所以我們平常感覺不到強力，它只管原子核裡面的事。把夸克關在質子、中子裡的，也是強力。', note: '強力最強，但作用範圍只有約 $10^{-15}$ m。' },
      { sec: '另外三種力', key: 'weak', t: '讓中子變身', say: '有些原子核裡的中子，會自己變成質子，這叫「衰變」。控制這件事的力叫弱力。', set: { mode: 'beta' }, see: ['lbl'], ctl: ['go'],
        do: { text: '按「讓中子衰變」，看它變成什麼。', test: l => l.done(), tip: '按下按鈕後等兩秒。' }, got: '中子變成質子，同時射出一顆電子。這叫 β 衰變，由弱力主導，作用範圍也非常短。', note: '弱力主導 β 衰變，作用範圍極短。' },
      { key: 'touch', t: '手為什麼不會穿過桌子？', say: '原子裡面明明大部分是空的，手卻壓不進桌子。', set: { mode: 'touch' }, see: [], ctl: [],
        ask: { q: '擋住手的是哪一種力？', opts: [['重力', '重力是把東西往下拉，不會把手往上推。'], ['強力', '強力只在原子核裡面有效，手和桌子離太遠了。'], ['電磁力']], ans: 2 }, after: ['lbl'], got: '是手和桌面的電子互相排斥。推、拉、摩擦、彈力，這些「碰到才有」的力，骨子裡都是電磁力。', note: '摩擦力、正向力、張力等接觸力，本質都是電磁力。' },
      { key: 'grav', t: '最弱卻管最大', say: '重力是四種力裡最弱的，兩顆質子之間的重力小到可以不管。但太陽卻能用它拉住行星。', set: { mode: 'sky' }, see: [], ctl: [],
        ask: { q: '最弱的重力，為什麼能主宰星球？', opts: [['因為星球帶很多電', '星球整體幾乎不帶電，正負電互相抵消了。'], ['因為質量只會累加、不會抵消，而且作用範圍無限遠']], ans: 1 }, got: '電有正有負，合起來就抵消了；質量沒有負的，越多就越強。', note: '重力最弱，但只會累加、範圍無限遠，所以主宰天體。' },
      { key: 'order', t: '排個順序', say: '畫面上是四種力的小抄，用你剛才看到的，把它們從強排到弱。', set: { mode: 'rank' }, see: [], ctl: [],
        build: [
          { q: '最強的是？', opts: [['強力'], ['重力', '重力是最弱的。']], ans: 0, add: '第 1：強力' },
          { q: '第二強的是讓電子留在原子裡的力：', opts: [['弱力', '讓電子留在原子裡的，是正負電的吸引。'], ['電磁力']], ans: 1, add: '第 2：電磁力' },
          { q: '第三是？', opts: [['弱力'], ['重力', '重力排在最後。']], ans: 0, add: '第 3：弱力，第 4：重力' }],
        after: ['done'], got: '強力、弱力的範圍很短；電磁力、重力的範圍無限遠。', note: '強弱順序：強力 ＞ 電磁力 ＞ 弱力 ＞ 重力。' },
    ], ex: { stem: '下列「現象—主導交互作用」的配對', title: '這件事歸誰管', set: { mode: 'beta' }, see: ['lbl'], lines: [
      { q: '「原子核的穩定」和「質子中子的結合」歸誰管？', opts: [['重力或弱力', '回想你關掉哪個開關，原子核就散了。'], ['強力']], ans: 1, add: '原子核的結合 → 強力' },
      { q: '「摩擦力」和「行星公轉」分別是？', opts: [['電磁力、重力'], ['強力、電磁力', '碰到才有的力是電磁力，天體運行是重力。']], ans: 0, add: '摩擦 → 電磁力，公轉 → 重力' },
      { q: '「中子 β 衰變」呢？', opts: [['弱力'], ['強力', '強力負責黏住，負責變身的是另一種。']], ans: 0, add: 'β 衰變 → 弱力' }] } },

    // ───────── coulomb ─────────
    coulomb: { steps: [
      { sec: '推還是拉', t: '兩顆都帶正電', say: '電荷有兩種：正電和負電。現在兩顆球都帶正電，箭頭是每顆球受到的力。', set: { q1: 1, q2: 1, r: 2 }, see: ['arr'], ctl: [],
        ask: { q: '看箭頭的方向，兩顆球是？', opts: [['互相推開'], ['互相拉近', '甲的箭頭指向左、乙的指向右，它們是往外還是往內？'], ['沒有力', '有箭頭就代表有受力。']], ans: 0 }, after: ['kind'], got: '同樣是正電，會互相排斥。', note: '同性電荷相斥。' },
      { t: '換一顆負電', say: '把乙球換成負電試試看。上面小小的是原本的樣子。', set: { q1: 1, q2: 1, r: 2, o: [1, 1, 2] }, see: ['arr', 'orig'], ctl: ['q2'],
        do: { text: '把乙球的電量調成 −1 份。', test: l => l.p.q2 === -1, tip: '把「乙球的電量」往左拉，經過 0 到 −1。' }, after: ['kind'], got: '箭頭都轉成朝向對方了。一正一負會互相吸引。', note: '異性電荷相吸。' },
      { t: '兩顆都帶負電呢？', say: '先想，再看結果。', set: { q1: -1, q2: -1, r: 2 }, see: [], ctl: [],
        ask: { q: '兩顆都帶負電，會怎樣？', opts: [['互相吸引', '看的是兩顆「一樣」還是「不一樣」，不是看正負。'], ['互相排斥'], ['沒有力', '兩顆都有帶電，就會有力。']], ans: 1 }, after: ['arr', 'kind'], got: '一樣的就相斥，不管都是正還是都是負。' },
      { sec: '電量的影響', t: '讓乙球的電變多', say: '距離和甲球都不動，只改乙球的電量。', set: { q1: 1, q2: 1, r: 2 }, see: ['arr', 'F'], ctl: ['q2'],
        rec: { id: 'c1', cols: ['乙的電量', '靜電力'], rows: [1, 2, 4].map(q => ({ name: `把乙球調到 +${q} 份`, test: l => l.p.q2 === q, vals: l => [q + ' 份', l.F().toFixed(0)], def: [q + ' 份', 9 * q + ''] })) }, got: '記好了，來看看這三個數字的關係。' },
      { t: '找出規律', say: '看表格：左邊是電量，右邊是力。', keep: true, see: ['arr', 'F'], ctl: [], tab: 'c1',
        ask: { q: '乙的電量變 2 倍，力變幾倍？', opts: [['2 倍'], ['4 倍', '看表：電量 1 → 2 時，力是 9 → 18。'], ['不變', '看表的右邊那一欄，數字有變。']], ans: 0 }, got: '電量幾倍，力就幾倍，成正比。' },
      { key: 'q', t: '兩顆都變 2 倍', say: '原本兩顆都是 1 份，力是 9。這次甲和乙都變成 2 份，距離不變。', set: { q1: 2, q2: 2, r: 2, o: [1, 1, 2] }, see: ['orig'], ctl: [], tab: 'c1',
        ask: { q: '力會變成原來（9）的幾倍？', opts: [['2 倍', '甲變 2 倍讓力變 2 倍，乙變 2 倍又讓力再變 2 倍。'], ['4 倍'], ['8 倍', '2 倍再 2 倍，是多少？']], ans: 1 }, after: ['arr', 'F'], got: '2 × 2 = 4 倍，變成 36。所以力和兩個電量的「乘積」成正比。', note: '力和兩個電量的乘積成正比。' },
      { key: 'pair', t: '誰受的力比較大？', say: '甲球帶 4 份電，乙球只帶 1 份。', set: { q1: 4, q2: 1, r: 3 }, see: [], ctl: [],
        ask: { q: '哪一顆受到的力比較大？', opts: [['甲，因為它的電比較多', '力是兩顆球「之間」的。甲推乙多大力，乙就推甲多大力。'], ['乙，因為它比較弱', '力是兩顆球「之間」的。甲推乙多大力，乙就推甲多大力。'], ['一樣大']], ans: 2 }, after: ['arr', 'Fv'], got: '都是 16。兩個力是一對作用力和反作用力，一定一樣大。', note: '兩顆球受的力一樣大、方向相反。' },
      { sec: '距離的影響', t: '把距離拉開', say: '現在只改距離，電量都是 1 份。', set: { q1: 1, q2: 1, r: 1 }, see: ['arr', 'dist', 'F', 'drag'], ctl: ['r'],
        rec: { id: 'c2', cols: ['距離 r', '靜電力'], rows: [1, 2, 3].map(r => ({ name: `把距離調到 ${r} 格`, test: l => l.p.r === r, vals: l => [r + ' 格', l.F().toFixed(0)], def: [r + ' 格', 36 / r / r + ''] })) }, got: '掉得很快！下一步算算看是幾分之一。' },
      { t: '距離變 2 倍', say: '回到一開始的問題。上面是原本的 1 格，下面是現在的 2 格。', keep: true, set: { r: 2, o: [1, 1, 1] }, see: ['arr', 'dist', 'F', 'orig'], ctl: [], tab: 'c2', cmp: true,
        ask: { q: '距離從 1 格變 2 格，力變成？', opts: [['一半', '36 的一半是 18，但表格裡是 9。'], ['四分之一'], ['三分之一', '36 ÷ 3 = 12，但表格裡是 9。']], ans: 1 }, got: '36 變成 9，是四分之一。4 正好是 2 × 2。' },
      { t: '距離變 3 倍', say: '一樣和原本的 1 格比。現在是 3 格。', keep: true, set: { r: 3, o: [1, 1, 1] }, see: ['arr', 'dist', 'F', 'orig'], ctl: [], tab: 'c2',
        ask: { q: '36 變成 4，是幾分之一？', opts: [['三分之一', '36 ÷ 3 = 12。'], ['六分之一', '36 ÷ 6 = 6。'], ['九分之一']], ans: 2 }, got: '九分之一，9 = 3 × 3。所以力和距離的「平方」成反比。', note: '力和距離的平方成反比：距離 n 倍，力變 $\\frac{1}{n^2}$。' },
      { key: 'law', t: '寫成公式', say: '把兩個發現合在一起。', keep: true, set: { r: 2 }, see: ['arr', 'dist', 'F'], ctl: [], tab: 'c2',
        build: [
          { q: '電量乘積越大，力越大。$q_1q_2$ 放在？', opts: [['分子（上面）'], ['分母（下面）', '放在下面的話，電量越大力會越小。']], ans: 0, add: '$q_1q_2$ 在上面' },
          { q: '距離那一項放在下面，要寫成？', opts: [['$r$', '這樣距離 2 倍，力只會剩一半。'], ['$r^2$'], ['$2r$', '代 r = 1 和 r = 2 檢查，只會差一半。']], ans: 1, add: '$\\frac{q_1q_2}{r^2}$' },
          { q: '前面還要乘上一個固定的比例常數 k：', opts: [['$F=k\\frac{q_1q_2}{r^2}$'], ['$F=k+\\frac{q_1q_2}{r^2}$', '比例常數是用乘的。']], ans: 0, add: '$F=k\\frac{q_1q_2}{r^2}$' }],
        got: '這就是庫侖定律。你剛才的兩張表就是它的內容。', note: '庫侖定律：$F=k\\frac{q_1q_2}{r^2}$' },
      { key: 'grav', t: '和萬有引力比一比', say: '任何兩個有質量的東西都會互相吸引，叫萬有引力：$F=G\\frac{Mm}{r^2}$。M 和 m 是質量，r 是距離，G 是固定的常數。和庫侖定律長得很像。', set: { q1: 1, q2: -1, r: 2 }, see: ['arr', 'kind'], ctl: [],
        ask: { q: '兩種力最大的不同是？', opts: [['萬有引力只會吸引，不會排斥'], ['萬有引力和距離無關', '公式裡一樣有 $r^2$。'], ['靜電力只會排斥', '一正一負時是互相吸引的。']], ans: 0 }, got: '質量沒有「負的」，所以引力永遠是吸引；電有正負，可以吸也可以推。在原子裡，靜電力遠比引力強，電子就是靠它留在原子核旁邊。', note: '引力只會吸引；靜電力可吸可斥。兩者都和距離平方成反比。' },
    ], ex: { stem: '兩點電荷間的靜電力原為 $F$', title: '距離變 3 倍', set: { r: 2 }, see: ['arr'], after: ['arr', 'dist', 'F'], lines: [
      { q: '電量沒有變，只有距離變。力和距離的關係是？', opts: [['和 r 成反比', '回想表格：距離 2 倍，力剩四分之一，不是一半。'], ['和 $r^2$ 成反比']], ans: 1, add: '力和 $r^2$ 成反比' },
      { q: '距離變 3 倍，$r^2$ 變幾倍？', opts: [['3 倍', '要平方：3 × 3。'], ['6 倍', '平方是自己乘自己，不是乘 2。'], ['9 倍']], ans: 2, add: '$r^2$ 變成 $3^2=9$ 倍' },
      { q: '所以力變成？', opts: [['$9F$', '離得更遠，力應該變小。'], ['$\\frac{F}{9}$']], ans: 1, add: '力變成 $\\frac{F}{9}$' }] } },

    // ───────── decay ─────────
    decay: { steps: [
      { sec: '三種射線', t: '不穩定的原子核', say: '有些原子核不穩定，會自己放出射線。常見的有 α、β、γ 三種。', set: { mode: 'shield', wall: 'none' }, see: [], ctl: [],
        ask: { q: '仔細看畫面，哪一種畫成波，而不是粒子？', opts: [['α', 'α 是四顆黏在一起的粒子。'], ['β', 'β 是一顆一顆的粒子。'], ['γ']], ans: 2 }, after: ['who'], got: 'α 是氦原子核（兩個質子加兩個中子），β 是電子，γ 是電磁波。', note: 'α 是氦原子核、β 是電子、γ 是電磁波。' },
      { key: 'pen', t: '誰最會穿牆？', say: '拿不同的東西擋擋看。', keep: true, set: { wall: 'none' }, see: ['who', 'res'], ctl: ['wall'],
        rec: { id: 'd1', cols: ['擋板', 'α', 'β', 'γ'], rows: [['paper', '一張紙'], ['al', '鋁板'], ['pb', '厚鉛磚']].map(([w, n], i) => ({ name: `用${n}擋`, test: l => l.p.wall === w, vals: l => [n, ...['a', 'b', 'g'].map(r => l.blocked(r) ? '擋住' : '穿過')], def: [n, '擋住', i > 0 ? '擋住' : '穿過', i > 1 ? '擋住' : '穿過'] })) }, got: '一張紙就擋得住 α，γ 卻要厚鉛磚才行。', note: '穿透力：α ＜ β ＜ γ。' },
      { t: '在身體外面', say: '看著表格想：這些放射源都在你的身體外面。', keep: true, set: { wall: 'paper' }, see: ['who', 'res'], ctl: [], tab: 'd1',
        ask: { q: '哪一種最危險？', opts: [['α', 'α 連一張紙都穿不過，皮膚就能擋下來。'], ['γ']], ans: 1 }, got: 'γ 能穿過身體，所以在體外最危險。但如果把放射性物質吃進肚子，α 反而最傷，因為能量全部集中在很小的地方。防護三招：時間短、距離遠、加屏蔽。', note: '防護三原則：時間短、距離遠、加屏蔽。' },
      { sec: '半衰期', key: 'half', t: '過一段時間，少一半', say: '這裡有 64 個不穩定的原子核（橘色）。按一次，就過一個「半衰期」。', set: { mode: 'half' }, see: ['cnt'], ctl: ['go'],
        rec: { id: 'd2', cols: ['過了幾個半衰期', '還剩幾個'], rows: [1, 2, 3].map(n => ({ name: `按到第 ${n} 個半衰期`, test: l => l.n() === n && l.settled(), vals: l => [n + ' 個', l.left() + ' 個'], def: [n + ' 個', 64 / 2 ** n + ' 個'] })) }, got: '64 → 32 → 16 → 8。', note: '半衰期：原子核數量剩一半所需的時間。' },
      { t: '找出規律', say: '看你的表格。', keep: true, see: ['cnt'], ctl: [], tab: 'd2',
        ask: { q: '每過一個半衰期？', opts: [['固定減少 32 個', '第二次只減少了 16 個。'], ['剩下的再少一半'], ['第二次就全部沒有了', '第二次之後還有 16 個。']], ans: 1 }, after: ['graph'], got: '每次都是「剩下的一半」，所以永遠是 1/2、1/4、1/8 這樣往下掉。' },
      { t: '加熱會變快嗎？', say: '很多反應加熱後會變快。剛才沒加熱時，過一個半衰期是 64 變成 32。', set: { mode: 'half', hot: false }, see: ['cnt'], ctl: ['hot', 'go'],
        do: { text: '打開「用火加熱」，再過一個半衰期，看剩幾個。', test: l => l.p.hot && l.n() >= 1 && l.settled(), tip: '先開加熱，再按「再過一個半衰期」。' }, got: '還是剩 32 個，剛好一半。半衰期不受溫度、壓力影響，只由是哪一種原子核決定。', note: '半衰期不受溫度、壓力影響。' },
      { sec: '衰變成什麼', key: 'alpha', t: '放出 α', was: true, say: '原子序是質子有幾個，決定它是哪一種元素。質量數是質子加中子一共幾個。α 會帶走 2 個質子和 2 個中子。', set: { mode: 'chain' }, see: ['az', 'AR', 'ZR'], ctl: ['alpha'],
        do: { text: '按「放出 α」，看兩個數字怎麼變。', test: l => l.A() === 234, tip: '按一次就好。' }, got: '質量數少 4（兩個質子加兩個中子），原子序少 2。鈾變成釷了！', note: 'α 衰變：質量數 −4、原子序 −2。' },
      { key: 'beta', t: '放出 β', was: true, say: '現在是釷-234。β 衰變是一個中子變成質子，再放出一顆電子。想想看：總數有變嗎？質子有變嗎？', set: { mode: 'chain' }, init: l => l.thorium(), see: ['az', 'AR', 'ZR'], ctl: [],
        ask: { q: 'β 衰變後，兩個數字會？', opts: [['質量數不變，原子序加 1'], ['質量數減 1，原子序不變', '中子變成質子，總數沒有少。質子多了一個。'], ['兩個都不變', '質子多了一個，原子序就會變。']], ans: 0 }, run: l => l.emit('b'), got: '看畫面：質量數還是 234，原子序從 90 變成 91，變成鏷了。至於 γ，只是放出能量，兩個數字都不變。', note: 'β 衰變：質量數不變、原子序 ＋1。' },
    ], ex: { stem: '碳-14 的半衰期約 5700 年', title: '算出古木的年紀', set: { mode: 'half' }, see: ['cnt', 'graph'], lines: [
      { q: '剩下 1/4，等於過了幾個半衰期？', opts: [['1 個', '1 個半衰期剩 1/2。'], ['2 個'], ['4 個', '1/2 再 1/2 就是 1/4。']], ans: 1, add: '$\\frac{1}{4}=\\frac{1}{2}\\times\\frac{1}{2}$ → 2 個半衰期' },
      { q: '每個半衰期 5700 年，所以年紀是？', opts: [['5700 ÷ 4', '過了 2 個半衰期，要用乘的。'], ['5700 × 2']], ans: 1, add: '5700 × 2 = 11400 年' }] } },
  });
})();
;
/* js/teach/ch3.js */
/*
 * 第 3 章 物體的運動：逐步教學。一個物件就是一步，一步只教一件事；欄位說明見 wave-lab/js/teach.js。
 * ex 是「帶你解題」：stem 對應題庫的應用題，lines 把解法拆成一行一問。
 */
(function () {
  const near = (a, b, e) => Math.abs(a - b) < (e || .001);
  Object.assign(WL.teach = WL.teach || {}, {
    // ───────── graph ─────────
    graph: { steps: [
      { sec: '什麼是速度', t: '每秒下一顆蛋', say: '水宮鳥開車往前。每過 1 秒，牠就在路上下一顆蛋。蛋上的數字是第幾秒。', set: { v0: 4, a: 0, T: 5, xm: 24, still: true }, see: ['ghost'], ctl: ['go'],
        do: { text: '按「出發」，等車子停下來。', test: l => l.done() && l.p.t > 4.5, tip: '按下「出發」後等 5 秒。' }, got: '留下了 0 到 5 號蛋。每一顆蛋都記著那一秒車子在哪裡。' },
      { t: '蛋和蛋的距離', say: '看相鄰兩顆蛋隔多遠。', keep: true, set: { v0: 4, a: 0, T: 5, xm: 24, still: true, t: 5 }, see: ['ghost'], ctl: [],
        ask: { q: '蛋和蛋的距離？', opts: [['越來越長', '比一比 0 號到 1 號，和 3 號到 4 號。'], ['都一樣長'], ['越來越短', '比一比 0 號到 1 號，和 3 號到 4 號。']], ans: 1 }, after: ['gap'], got: '每一段都是 4 公尺。每秒走一樣遠，叫做等速。' },
      { key: 'v', t: '算出速度', say: '第 5 秒時，車子在 20 m 的地方。看下面的尺，單位是公尺。', keep: true, set: { v0: 4, a: 0, T: 5, xm: 24, still: true, t: 5 }, see: ['ghost'], ctl: [],
        ask: { q: '每秒前進幾公尺？', opts: [['4 公尺'], ['5 公尺', '5 是秒數。20 公尺平均分給 5 秒。'], ['20 公尺', '那是 5 秒走的總距離。']], ans: 0 }, got: '20 ÷ 5 = 4，寫成 4 m/s。每秒移動多少，就是速度。位置改變了多少，課本叫「位移」。', note: '速度：每秒的位移，單位 m/s。' },
      { t: '畫成圖', say: '下面多了一張圖：橫的是時間，直的是速度。圖線是平平的一條。', keep: true, set: { v0: 4, a: 0, T: 5, xm: 24, still: true, t: 5 }, see: ['ghost', 'graph'], ctl: ['go'],
        ask: { q: '這條水平線的意思是？', opts: [['車子停著不動', '停著的話，速度是 0，線會貼在橫軸上。'], ['速度一直是 4，沒有改變'], ['位置沒有改變', '直的那一軸是速度，不是位置。']], ans: 1 }, got: '看圖先看直軸是什麼。這是 v–t 圖，水平線代表速度不變。', note: 'v–t 圖的水平線：等速。' },
      { sec: '什麼是加速度', t: '越來越快的車', say: '這次從靜止出發，慢慢加速。拉動時間，把速度記下來。', set: { v0: 0, a: 2, t: 0, xm: 24, still: true }, see: ['ghost', 'graph', 't', 'v', 'drag'], ctl: ['t'],
        rec: { id: 'g1', cols: ['時間', '速度'], rows: [1, 2, 3].map(t => ({ name: `把時間拉到 ${t} 秒`, test: l => near(l.p.t, t, .01), vals: l => [t + ' 秒', l.v(t).toFixed(0) + ' m/s'], def: [t + ' 秒', 2 * t + ' m/s'] })) }, got: '速度一直變大，蛋也越下越開。', after: ['gap'] },
      { key: 'a', t: '每秒多多少？', say: '看你的表格：2、4、6。', keep: true, set: { v0: 0, a: 2, t: 3, xm: 24, still: true }, see: ['ghost', 'graph'], ctl: [], tab: 'g1',
        ask: { q: '每過 1 秒，速度多了多少？', opts: [['2 m/s'], ['6 m/s', '6 是第 3 秒的速度，不是每秒增加的量。'], ['每次都不一樣', '4 − 2 和 6 − 4 各是多少？']], ans: 0 }, got: '每秒多 2 m/s，這叫加速度 a = 2 m/s²。', note: '加速度：每秒速度的變化，單位 m/s²。' },
      { key: 'slope', t: '從圖上讀加速度', say: '看第 1 秒到第 3 秒：藍線是時間過了多少，橘線是速度多了多少。', keep: true, set: { v0: 0, a: 2, t: 4, xm: 24, still: true }, see: ['graph', 'slope'], ctl: [],
        build: [
          { q: '第 1 秒到第 3 秒，時間過了？', opts: [['3 秒', '3 − 1 是多少？'], ['2 秒']], ans: 1, add: '時間過了 2 秒' },
          { q: '速度從 2 變成 6，多了？', opts: [['4 m/s'], ['6 m/s', '6 − 2 是多少？']], ans: 0, add: '速度多了 4 m/s' },
          { q: '加速度怎麼算？', opts: [['4 ÷ 2'], ['2 ÷ 4', '要算「每秒」多多少，是用速度的變化除以時間。'], ['4 × 2', '要算「每秒」多多少，用除的。']], ans: 0, add: '$a=\\frac{\\Delta v}{\\Delta t}=\\frac{4}{2}=2\\,\\mathrm{m/s^2}$' }], after: ['slopeV'],
        got: '「直的變化 ÷ 橫的變化」就是斜率。所以 v–t 圖的斜率就是加速度。', note: 'v–t 圖的斜率 = 加速度。' },
      { t: '讓線更陡', say: '現在換你控制加速度。', set: { v0: 0, a: 1, t: 3, xm: 24, still: true }, see: ['graph', 'v'], ctl: ['a'],
        do: { text: '調整加速度，讓第 3 秒的速度變成 9 m/s。', test: l => l.p.a === 3, tip: '3 秒要多 9，每秒要多多少？' }, got: '加速度 3 m/s²。線越陡，加速度越大。' },
      { t: '往下斜的線', say: '這次一開始有 8 m/s，圖線往下斜。', set: { v0: 8, a: -2, t: 3, xm: 24, still: true }, see: ['ghost', 'graph'], ctl: [],
        ask: { q: '車子的速度？', opts: [['每秒多 2 m/s', '線往右下走，速度是變大還是變小？'], ['每秒少 2 m/s'], ['沒有變', '沒有變的話，線會是水平的。']], ans: 1 }, after: ['gap'], got: '每秒少 2，加速度記成 −2 m/s²。蛋也越下越密：7、5、3 公尺。' },
      { key: 'top', t: '速度是零的那一瞬間', say: '第 4 秒，速度剛好是 0。看圖線穿過橫軸的地方。', keep: true, set: { v0: 8, a: -2, t: 4, xm: 24, still: true }, see: ['graph', 'v', 't'], ctl: [], cmp: true,
        ask: { q: '這一瞬間的加速度是？', opts: [['0，因為速度是 0', '加速度看的是「斜率」。圖線在這裡有變平嗎？'], ['−2 m/s²']], ans: 1 }, got: '線的斜率一直沒變，加速度還是 −2。速度是 0，不代表加速度是 0。', note: '速度為零時，加速度不一定為零。' },
      { t: '接下來會怎樣？', say: '記住車子現在的位置：16 m。加速度還在，時間繼續走。', keep: true, set: { v0: 8, a: -2, t: 4, xm: 24, still: true }, see: ['graph', 'v', 't', 'ghost', 'vel', 'drag'], ctl: ['t'],
        do: { text: '把時間拉到第 6 秒，看車子往哪邊走。', test: l => l.p.t >= 5.9 && l.p.t < 6.1, tip: '拉動「時間 t」，或直接在圖上拖曳。' }, got: '車子倒退，回到 12 m 了，速度變成負的。往上丟的球也一樣：到最高點停一下，重力還在，所以會掉下來。' },
      { sec: '走了多遠', key: 'area', t: '面積藏著距離', say: '回到等速 4 m/s，走 5 秒。黃色是圖線下方的面積。', set: { v0: 4, a: 0, t: 5, xm: 24, still: true }, see: ['graph', 'area', 'ghost'], ctl: [],
        ask: { q: '黃色長方形的面積是？', opts: [['9', '長方形面積是長「乘」寬。'], ['20'], ['4', '那是高。還要乘上底 5。']], ans: 1 }, got: '4 × 5 = 20，剛好就是車子走的 20 m！v–t 圖下方的面積就是位移。', note: 'v–t 圖下方的面積 = 位移。' },
      { t: '加速的時候也可以嗎？', say: '從靜止、每秒加 2，走了 4 秒。這次黃色是三角形。', set: { v0: 0, a: 2, t: 4, xm: 24, still: true }, see: ['graph', 'area'], ctl: [],
        build: [
          { q: '三角形的底是 4 秒。高是第 4 秒的速度：', opts: [['2 m/s', '2 是每秒增加的量，4 秒後是多少？'], ['8 m/s']], ans: 1, add: '底 4、高 8' },
          { q: '三角形的面積是？', opts: [['4 × 8 = 32', '三角形要再除以 2。'], ['4 × 8 ÷ 2 = 16']], ans: 1, add: '$\\frac{1}{2}\\times4\\times8=16\\,\\mathrm{m}$' }],
        after: ['ghost', 'x'], got: '看車子的位置：16 m，完全一樣。只要會算面積，就不用死背公式。', note: '從靜止加速：三角形面積 $\\frac{1}{2}\\times$ 時間 $\\times$ 末速。' },
    ], ex: { stem: '汽車以 $20 \\text{ m/s}$ 等速行駛', title: '煞車滑行多遠', set: { v0: 8, a: -2, t: 4, still: true }, see: ['graph', 'area'], lines: [
      { q: '每秒少 4 m/s，從 20 m/s 到停下來要幾秒？', opts: [['4 秒', '4 是每秒減少的量。20 ÷ 4 = ？'], ['5 秒'], ['80 秒', '要用除的：20 ÷ 4。']], ans: 1, add: '時間 = 20 ÷ 4 = 5 秒' },
      { q: '畫成 v–t 圖，圖線下方是什麼形狀？', opts: [['長方形', '速度一直在變小，上面的邊是斜的。'], ['三角形']], ans: 1, add: '三角形：底 5、高 20' },
      { q: '面積就是滑行距離：', opts: [['5 × 20 = 100', '三角形要除以 2。'], ['5 × 20 ÷ 2 = 50']], ans: 1, add: '$\\frac{1}{2}\\times5\\times20=50\\,\\mathrm{m}$' }] } },

    // ───────── force ─────────
    force: { steps: [
      { sec: '沒有力會怎樣', key: 'inertia', t: '冰面上的車', say: '車子在光滑的冰面上，一開始就有 4 m/s，沒有人推它。下面記錄每一秒的速率。', set: { R: 0, L: 0, v0: 4 }, see: ['bars'], ctl: ['go'], wait: { text: '先看它跑完 4 秒，五根長條都出現再回答。', test: l => l.over() },
        ask: { q: '看長條圖，車子的速率？', opts: [['越來越慢', '每一根長條一樣高嗎？'], ['一直是 4 m/s'], ['馬上停下來', '每一秒都有長條，它還在動。']], ans: 1 }, got: '沒有人推，它也不會停，一直用同樣的速率直直走。這叫慣性。公車急煞時人會往前倒，也是因為身體還想照原來的速率前進。', note: '慣性：不受力時，靜止的繼續靜止，運動的維持等速直線運動。' },
      { t: '那平常為什麼會停？', say: '生活中的東西滑一下就停了，因為地面會擋它。虛線框是冰面上原本的速率。', set: { R: 0, L: 0, v0: 4 }, see: ['bars', 'fr', 'was'], ctl: ['fric'],
        do: { text: '打開「地面有摩擦」，看長條和虛線框差多少。', test: l => l.p.fric && l.over(), tip: '打開開關後，等它跑完 4 秒。' }, got: '是摩擦力讓它慢下來，不是因為「沒有力」才停。' },
      { sec: '有力會怎樣', key: 'push', t: '一直推它', say: '回到冰面。車子從靜止開始，用 4 N 的力一直推。', set: { R: 4, m: 2 }, see: ['bars'], ctl: ['go'], wait: { text: '先看它跑完 4 秒，五根長條都出現再回答。', test: l => l.over() },
        ask: { q: '速率每秒的變化是？', opts: [['每秒都一樣，是 4 m/s', '長條一根比一根高。'], ['每秒多 2 m/s'], ['每秒多 8 m/s', '8 是第 4 秒的速率。看相鄰兩根差多少。']], ans: 1 }, got: '0、2、4、6、8，每秒多 2，加速度是 2 m/s²。力會讓速度「改變」。', note: '受到合力時，物體會加速。' },
      { t: '推大力一點', say: '質量固定 2 kg，只改推力。加速度就是每秒多多少速率，數字在畫面下方。', set: { R: 2, m: 2 }, see: ['bars', 'aR'], ctl: ['R'],
        rec: { id: 'f1', cols: ['力 F', '加速度 a'], rows: [2, 4, 8].map(F => ({ name: `把向右的力調到 ${F} N`, test: l => l.p.R === F, vals: l => [F + ' N', (F / 2).toFixed(0) + ' m/s²'], def: [F + ' N', F / 2 + ' m/s²'] })) }, got: '力越大，加速越快。' },
      { t: '力和加速度', say: '看剛才記的表格：左邊是力，右邊是加速度。', keep: true, see: ['bars'], ctl: [], tab: 'f1',
        ask: { q: '力變成 2 倍，加速度變成？', opts: [['2 倍'], ['4 倍', '2 N → 4 N 時，加速度是 1 → 2。'], ['一半', '看右邊那一欄，是變大還是變小？']], ans: 0 }, got: '成正比：力幾倍，加速度就幾倍。' },
      { t: '換重一點的車', say: '這次推力固定 4 N，改變車子的質量。', set: { R: 4, m: 1 }, see: ['bars', 'aR'], ctl: ['m'],
        rec: { id: 'f2', cols: ['質量 m', '加速度 a'], rows: [1, 2, 4].map(m => ({ name: `把質量調到 ${m} kg`, test: l => l.p.m === m, vals: l => [m + ' kg', (4 / m).toFixed(0) + ' m/s²'], def: [m + ' kg', 4 / m + ' m/s²'] })) }, got: '同樣的力，越重越推不動。' },
      { key: 'fma', t: '寫成公式', say: '用兩張表的結果，把加速度的算式拼出來。', keep: true, see: ['bars'], ctl: [], tab: 'f2',
        build: [
          { q: '質量變 2 倍，加速度變成？', opts: [['2 倍', '1 kg → 2 kg 時，加速度是 4 → 2。'], ['一半']], ans: 1, add: '質量越大，加速度越小（成反比）' },
          { q: '力越大越快、質量越大越慢。加速度 a 等於？', opts: [['$\\frac{F}{m}$'], ['$\\frac{m}{F}$', '這樣力越大，加速度會越小。'], ['$F\\times m$', '這樣質量越大，加速度會越大。']], ans: 0, add: '$a=\\frac{F}{m}$' },
          { q: '兩邊都乘以 m：', opts: [['$F=ma$'], ['$F=\\frac{a}{m}$', '$a=\\frac{F}{m}$，兩邊同乘 m，左邊是 m × a。']], ans: 0, add: '$F=ma$' }],
        got: '用表格檢查：4 N 推 2 kg，a = 4 ÷ 2 = 2，沒錯。', note: '牛頓第二定律：$F=ma$' },
      { key: 'net', t: '兩邊都有力', say: '右邊 6 N、左邊 2 N，同時作用在 2 kg 的車上。', set: { R: 6, L: 2, m: 2 }, see: [], ctl: [],
        ask: { q: '加速度是多少？', opts: [['3 m/s²', '你只用了右邊的 6 N，左邊的 2 N 也在拉它。'], ['4 m/s²', '你把兩個力加起來了。方向相反要相減。'], ['2 m/s²']], ans: 2 }, after: ['net', 'aR', 'bars'], got: '先算合力 6 − 2 = 4 N，再除以 2 kg，得 2 m/s²。公式裡的 F 是「合力」。', note: 'F 是合力：同方向相加，反方向相減。' },
      { t: '讓合力變成零', say: '車子正以 4 m/s 前進，右邊有 6 N 在推。', set: { R: 6, L: 0, m: 2, v0: 4 }, see: ['net'], ctl: ['L'],
        do: { text: '調整向左的力，讓合力剛好是 0。', test: l => l.net() === 0, tip: '向左也要 6 N。' }, got: '合力是 0 了。車子接下來會停嗎？下一步看。' },
      { key: 'bal', t: '合力是零', say: '推的力和擋的力一樣大。', keep: true, set: { R: 6, L: 6, m: 2, v0: 4 }, see: ['net', 'bars'], ctl: ['go'], wait: { text: '先看它跑完 4 秒再回答。', test: l => l.over() }, cmp: true,
        ask: { q: '看長條圖，車子？', opts: [['慢慢停下來', '每一根長條一樣高，代表什麼？'], ['一直用 4 m/s 前進'], ['馬上停住', '每一秒的速率都是 4，它還在動。']], ans: 1 }, got: '合力 0，加速度就是 0，速度「不改變」，所以繼續等速前進。電梯等速上升時也是這樣：拉力剛好等於重力。', note: '合力為零：靜止或等速直線運動。' },
      { sec: '力總是成對', t: '冰上互推', say: '左邊的水宮鳥比較輕（1 份重），右邊的比較重（2 份重）。他們互相推一下。', set: { mode: 'pair', m1: 1, m2: 2 }, see: [], ctl: ['go'],
        ask: { q: '推的時候，誰受到的力比較大？', opts: [['輕的，因為他被推得比較遠', '跑得遠不代表力比較大，也可能是因為比較輕。'], ['重的，因為他力氣大', '左邊推右邊多大力，右邊就會推回來多大力。'], ['一樣大']], ans: 2 }, after: ['pairF'], run: l => l.go(), got: '看重播的箭頭：兩個力一定一樣大、方向相反，叫作用力和反作用力。', note: '作用力與反作用力：等大、反向、作用在不同物體上。' },
      { t: '那誰跑得快？', say: '受力一樣大，但質量不一樣。', keep: true, set: { mode: 'pair', m1: 1, m2: 2 }, see: ['pairF'], ctl: ['go'],
        ask: { q: '用 $a=\\frac{F}{m}$ 想，誰會跑得比較快？', opts: [['輕的'], ['重的', '力一樣大時，質量越大，加速度越小。'], ['一樣快', '力一樣，但質量不同，加速度會不同。']], ans: 0 }, after: ['pairV'], run: l => l.go(), got: '力相同，輕的加速度大。「受力大小」和「跑多快」是兩回事。' },
      { key: 'third', t: '會不會互相抵消？', say: '畫面停在互推的那一刻：兩個力一樣大、方向又相反。', keep: true, set: { mode: 'pair', m1: 1, m2: 2, hold: true }, see: ['pairF'], ctl: [],
        ask: { q: '那為什麼兩個人都會動，沒有抵消？', opts: [['因為兩個力作用在不同的人身上'], ['因為其中一個力比較大', '剛剛才確認過，兩個力一樣大。'], ['因為冰很滑', '在哪裡都一樣。看看兩個箭頭各畫在誰身上。']], ans: 0 }, got: '要「作用在同一個物體上」的力才能相加或抵消。每個人只受到一個水平的力，所以都會動。' },
    ], ex: { stem: '質量 $2$ kg 的物體置於光滑水平面上', title: '兩個方向相反的力', set: { R: 10, L: 4, m: 2 }, see: [], after: ['net', 'aR', 'bars'], lines: [
      { q: '第一步先求合力。向右 10 N、向左 4 N：', opts: [['14 N', '方向相反要相減。'], ['6 N，向右'], ['6 N，向左', '比較大的是向右的 10 N。']], ans: 1, add: '合力 = 10 − 4 = 6 N，向右' },
      { q: '再用 F = ma，加速度是？', opts: [['6 × 2', '$a=\\frac{F}{m}$，是用除的。'], ['6 ÷ 2'], ['2 ÷ 6', '分子是力，分母是質量。']], ans: 1, add: '$a=\\frac{F}{m}=\\frac{6}{2}=3\\,\\mathrm{m/s^2}$' },
      { q: '方向呢？', opts: [['和合力同方向，向右'], ['向左', '加速度的方向永遠和合力一樣。']], ans: 0, add: '方向向右' }] } },

    // ───────── spring ─────────
    spring: { steps: [
      { sec: '彈簧的力', t: '掛越重，伸越長', say: '彈簧下面掛東西。虛線是沒掛東西時的位置。', set: { mode: 'spring', F: 0, k: 100 }, see: ['FR', 'xR'], ctl: ['F'],
        rec: { id: 'p1', cols: ['掛上的重量', '伸長'], rows: [2, 4, 6].map(F => ({ name: `掛上 ${F} N`, test: l => l.p.F === F, vals: l => [F + ' N', l.cm().toFixed(0) + ' cm'], def: [F + ' N', F + ' cm'] })) }, got: '三次都記好了。下一步看看數字有什麼關係。' },
      { key: 'hooke', t: '找出規律', say: '看剛才記的表格：左邊是重量，右邊是伸長多少。', keep: true, set: { F: 6 }, see: [], ctl: [], tab: 'p1',
        ask: { q: '重量變 2 倍，伸長變幾倍？', opts: [['2 倍'], ['4 倍', '2 N → 4 N 時，伸長是 2 → 4 公分。'], ['不變', '看右邊那一欄。']], ans: 0 }, got: '成正比。這叫虎克定律，彈簧秤就是靠它。但拉太長、超過彈性限度就不準了。', note: '虎克定律：彈力和伸長量成正比（彈性限度內）。' },
      { t: '彈簧往哪邊拉？', say: '紅色箭頭是重力，往下 6 N。可是重物停著不動，表示合力是零。', keep: true, set: { F: 6 }, see: ['Fg'], ctl: [],
        ask: { q: '重力把它往下拉 6 N，彈簧給它的力是？', opts: [['往上 6 N'], ['往下 6 N', '這樣合力就不是零了。'], ['沒有力', '那它會掉下去。']], ans: 0 }, after: ['Fs'], got: '彈力往上。彈簧總是想「回到原來的長度」：拉長它就往回拉，壓短它就往外推。', note: '彈力的方向永遠指向恢復原長。' },
      { key: 'k', t: '換一條硬的', was: true, say: '現在這條是軟的，掛 6 N 伸長 6 公分。換一條硬的，一樣掛 6 N。', keep: true, set: { F: 6, k: 100 }, see: ['FR', 'xR'], ctl: ['k'],
        do: { text: '換成硬的彈簧，看伸長變多少。', test: l => l.p.k === 200, tip: '按「硬的 200 N/m」。' }, got: '只伸長 3 公分。越硬的彈簧，力常數 k 越大，越不容易拉長。' },
      { t: '寫成公式', say: '軟彈簧 k = 100 N/m，表示拉長 1 公尺要 100 N。', set: { mode: 'spring', F: 6, k: 100 }, see: ['FR', 'xR'], ctl: [],
        build: [
          { q: '伸長 6 公分是幾公尺？', opts: [['0.6 m', '100 公分才是 1 公尺。'], ['0.06 m']], ans: 1, add: 'x = 0.06 m' },
          { q: '100 N/m 和 0.06 m，怎麼得到 6 N？', opts: [['相乘'], ['相除', '100 ÷ 0.06 不是 6。']], ans: 0, add: '100 × 0.06 = 6' },
          { q: '所以公式是？', opts: [['$F=kx$'], ['$F=\\frac{k}{x}$', '伸越長力要越大，x 不能在分母。']], ans: 0, add: '$F=kx$' }],
        got: '記得 x 要用公尺。', note: '虎克定律公式：$F=kx$。k 越大彈簧越硬，x 用公尺。' },
      { sec: '會自己調整的摩擦力', key: 'static', t: '推不動的箱子', say: '木箱重 50 N，用 5 N 去拉，它沒有動。', set: { mode: 'fric', pull: 5, load: false }, see: [], ctl: [],
        ask: { q: '這時候的摩擦力是多少？', opts: [['0，因為沒有動', '有 5 N 在拉它，合力要是零，一定有別的力抵消。'], ['5 N'], ['50 N', '50 N 是重量。摩擦力只要抵消拉力就好。']], ans: 1 }, after: ['f'], got: '箱子不動，合力是零，所以摩擦力剛好也是 5 N。' },
      { t: '拉大力一點', say: '慢慢加大拉力，看摩擦力怎麼變。', keep: true, set: { pull: 0 }, see: ['f', 'pR', 'fR'], ctl: ['pull'],
        rec: { id: 'p2', cols: ['拉力', '摩擦力', '箱子'], rows: [5, 10, 15].map(F => ({ name: `拉力調到 ${F} N`, test: l => l.p.pull === F && !l.moving(), vals: l => [F + ' N', l.f() + ' N', '沒有動'], def: [F + ' N', F + ' N', '沒有動'] })) }, got: '拉多少，它就擋多少。還沒滑動時的摩擦力叫靜摩擦力，會自己調整。', note: '沒滑動時：靜摩擦力 ＝ 拉力。' },
      { key: 'kin', t: '再大一點點', was: true, say: '15 N 已經是極限，叫最大靜摩擦力。', keep: true, set: { pull: 15 }, see: ['f', 'pR', 'fR'], ctl: ['pull'],
        do: { text: '把拉力調到 16 N 以上，看摩擦力變多少。', test: l => l.p.pull >= 16, tip: '再往右拉一點就好。' }, after: ['graph'], got: '箱子滑動了，而且摩擦力反而掉到 12 N！滑動後叫動摩擦力，大小固定，比最大靜摩擦力小一點。', note: '滑動後：動摩擦力固定，略小於最大靜摩擦力。' },
      { key: 'load', t: '疊上另一個箱子', say: '一個箱子時，超過 15 N 就滑動了。疊上一樣重的箱子，接觸面會壓得更緊。', keep: true, set: { pull: 16, load: false }, see: ['f', 'graph', 'pR', 'fR'], ctl: ['load', 'pull'],
        do: { text: '疊上另一個箱子，再找出要多大的力才拉得動。', test: l => l.p.load && l.p.pull > 30, tip: '打開「再疊一個」，然後把拉力加到超過 30 N。' }, got: '要超過 30 N，剛好變 2 倍。壓得越緊，最大靜摩擦力和動摩擦力都越大。', note: '壓得越緊，摩擦力越大。' },
    ], ex: { stem: '彈性常數 $k = 200', title: '彈簧伸長多少', set: { mode: 'spring', F: 10, k: 200 }, see: ['Fg'], after: ['Fg', 'Fs', 'xR'], lines: [
      { q: '1 kg 的物體，重力是多少？', opts: [['1 N', '重力 = mg = 1 × 10。'], ['10 N']], ans: 1, add: '重力 = 1 × 10 = 10 N' },
      { q: '靜止時，彈力等於？', opts: [['10 N'], ['200 N', '200 是力常數，不是力。']], ans: 0, add: '彈力 = 重力 = 10 N' },
      { q: '用 $F=kx$，x 是多少？', opts: [['10 ÷ 200 = 0.05 m'], ['200 ÷ 10 = 20 m', 'x = F ÷ k，除反了。']], ans: 0, add: 'x = 10 ÷ 200 = 0.05 m = 5 cm' }] } },

    // ───────── orbit ─────────
    orbit: { steps: [
      { sec: '軌道的形狀', key: 'focus', t: '太陽在哪裡？', say: '行星的軌道是橢圓。白色的叉叉是橢圓的正中心。', set: { a: 2.5, e: .5 }, see: ['sun', 'mid'], ctl: [],
        ask: { q: '太陽在橢圓的？', opts: [['正中心', '叉叉才是中心，太陽偏到哪裡去了？'], ['偏在一邊']], ans: 1 }, got: '太陽在橢圓的一個「焦點」上，不在中心。這是克卜勒第一定律。', note: '第一定律：軌道是橢圓，太陽在一個焦點上。' },
      { key: 'free', t: '如果沒有引力', say: '橘色箭頭是太陽拉行星的引力，綠色箭頭是行星前進的方向。', set: { a: 2.5, e: .3 }, see: ['sun', 'grav', 'vel'], ctl: ['grav'],
        do: { text: '關掉太陽的引力，看行星會怎麼跑。', test: l => l.flying() > 1.3, tip: '關掉「太陽的引力」開關。' }, got: '它沿著直線飛走了。所以行星能一直繞圈，是引力一直把它拉彎。太空站繞地球也一樣，它隨時都受到引力。', note: '引力讓行星繞行；沒有引力就會直線飛走。' },
      { t: '太空人為什麼會飄？', say: '換成太空站繞地球。國際太空站的高度，引力還有地面的九成左右。', set: { a: 2, e: 0, earth: true }, see: ['grav', 'vel'], ctl: [],
        ask: { q: '既然有引力，太空人為什麼會飄浮？', opts: [['因為引力太小了', '還有九成呢！而且沒有引力的話，太空站會直線飛走。'], ['因為他和太空站一起往下掉'], ['因為太空沒有空氣', '有沒有空氣和引力無關。']], ans: 1 }, got: '太空站和太空人一起被引力拉著落下，腳下沒有東西撐著，就覺得沒有重量。' },
      { sec: '有時快有時慢', t: '哪裡比較快？', say: '離太陽最近的點叫近日點，最遠的叫遠日點。盯著水宮鳥看一圈。', set: { a: 2.5, e: .6 }, see: ['sun', 'ends'], ctl: [], cmp: true, wait: { text: '先看牠繞完一圈，再回答。', test: l => l.laps() >= 1 },
        ask: { q: '水宮鳥在哪裡跑得比較快？', opts: [['近日點'], ['遠日點', '再看一圈，比較它經過兩端時的樣子。'], ['都一樣快', '再看一圈，比較它經過兩端時的樣子。']], ans: 0 }, after: ['vel'], got: '靠近太陽時跑得快，離得遠時慢慢晃。看綠色箭頭的長短就知道。' },
      { key: 'area', t: '掃過的面積', say: '甲、乙兩塊，是行星在「一樣長的時間」裡，和太陽連線掃過的地方。', set: { a: 2.5, e: .6, sect: true }, see: ['sun', 'ends'], ctl: [],
        ask: { q: '甲短短胖胖，乙長長瘦瘦。哪一塊面積大？', opts: [['甲比較大', '看起來胖，但是比較短。'], ['乙比較大', '看起來長，但是比較瘦。'], ['一樣大']], ans: 2 }, after: ['areaV'], got: '一樣大！相同時間掃過相同面積，這是克卜勒第二定律。', note: '第二定律：相同時間掃過相同面積，所以近日點快、遠日點慢。' },
      { t: '用面積解釋快慢', say: '甲那邊離太陽近，半徑很短。', keep: true, set: { a: 2.5, e: .6, sect: true }, see: ['sun', 'ends', 'areaV'], ctl: [],
        ask: { q: '半徑短，要掃出一樣大的面積，行星必須？', opts: [['跑得快一點，掃寬一點'], ['跑得慢一點', '半徑短又走得少，面積就更小了。']], ans: 0 }, got: '所以離太陽近時一定要跑得快。' },
      { sec: '遠的要繞多久', t: '離太陽 4 倍遠', say: '改成正圓軌道。藍色虛線是地球，半徑 1 格，繞一圈 1 年。慢慢換到更遠的軌道。', set: { a: 1, e: 0 }, see: ['sun', 'ref', 'TR'], ctl: ['a'],
        rec: { id: 'o1', cols: ['半徑 r', '繞一圈 T'], rows: [1, 2, 4].map(a => ({ name: `把半徑調到 ${a} 格`, test: l => l.p.a === a, vals: l => [a + ' 格', l.T().toFixed(2) + ' 年'], def: [a + ' 格', Math.pow(a, 1.5).toFixed(2) + ' 年'] })) }, got: '越遠，繞一圈越久。' },
      { t: '4 倍遠就是 4 倍久嗎？', say: '看表格最上面和最下面那兩排：半徑從 1 格變成 4 格。', keep: true, set: { a: 4, e: 0 }, see: ['sun', 'ref'], ctl: [], tab: 'o1',
        ask: { q: '半徑變 4 倍，時間變幾倍？', opts: [['4 倍', '看表：1 年變成 8 年。'], ['8 倍'], ['16 倍', '看表：1 年變成 8 年。']], ans: 1 }, got: '是 8 倍，比 4 倍還多。這兩個數字之間藏著什麼規律？' },
      { t: '把數字乘乘看', say: '克卜勒試了很多種算法。我們幫你算好 $r^3$（r × r × r）和 $T^2$（T × T）。', set: { a: 1, e: 0 }, see: ['sun', 'ref', 'TR'], ctl: ['a'],
        rec: { id: 'o2', cols: ['r', 'T', 'r³', 'T²'], rows: [1, 2, 4].map(a => ({ name: `再把半徑調到 ${a} 格`, test: l => l.p.a === a, vals: l => [a + '', l.T().toFixed(2), a ** 3 + '', (l.T() ** 2).toFixed(0)], def: [a + '', Math.pow(a, 1.5).toFixed(2), a ** 3 + '', a ** 3 + ''] })) }, got: '看看右邊兩欄。' },
      { key: 'third', t: '發現了什麼？', say: '一排一排看，比較 $r^3$ 和 $T^2$。', keep: true, set: { a: 4, e: 0 }, see: ['sun', 'ref'], ctl: [], tab: 'o2',
        ask: { q: '$r^3$ 和 $T^2$ 的關係是？', opts: [['每一排都一樣'], ['r³ 比較大', '一排一排比：1 和 1、8 和 8、64 和 64。'], ['沒有規律', '一排一排比：1 和 1、8 和 8、64 和 64。']], ans: 0 }, got: '所以 $T^2$ 和 $r^3$ 成正比，這是克卜勒第三定律。只要繞的是同一個太陽，每顆行星都適用。', note: '第三定律：週期平方和軌道半徑立方成正比，$T^2\\propto r^3$（繞同一個中心天體）。' },
      { key: 'slow', t: '遠的行星跑得快還是慢？', say: '半徑 4 倍，繞一圈的路也是 4 倍長，但時間要 8 倍。綠色箭頭越長，代表跑得越快。', keep: true, set: { a: 4, e: 0 }, see: ['sun', 'ref'], ctl: [],
        ask: { q: '所以遠的行星，速率是地球的？', opts: [['2 倍', '路程 4 倍、時間 8 倍：4 ÷ 8 是多少？'], ['一半'], ['一樣', '路程和時間增加的倍數不同。']], ans: 1 }, after: ['vel'], got: '4 ÷ 8 = 一半，遠的箭頭也只有地球的一半長。人造衛星繞地球也一樣：越高越慢。同步衛星就是高到剛好一天繞一圈，又在赤道上空，所以看起來停在天上不動。', note: '軌道越大，週期越長、速率越慢。' },
    ], ex: { stem: '行星 A 與行星 B 繞同一恆星', title: '比較兩顆行星的週期', set: { a: 4, e: 0 }, see: ['sun', 'ref'], after: ['sun', 'ref', 'TR', 'aR'], lines: [
      { q: '用第三定律 $T^2\\propto r^3$。半徑比是 4：1，$r^3$ 的比是？', opts: [['12：1', '三次方是 4 × 4 × 4。'], ['16：1', '那是平方。'], ['64：1']], ans: 2, add: '$r^3$ 的比 = 64：1' },
      { q: '所以 $T^2$ 的比是？', opts: [['64：1'], ['8：1', '還沒開根號，T² 和 r³ 的比一樣。']], ans: 0, add: '$T^2$ 的比 = 64：1' },
      { q: 'T 的比要再開根號：', opts: [['32：1', '開根號不是除以 2。'], ['8：1']], ans: 1, add: '$\\sqrt{64}=8$，週期比 8：1' }] } },
  });
})();
;
/* js/teach/ch4.js */
/*
 * 第 4 章 電與磁的統一：逐步教學。一個物件就是一步，一步只教一件事；欄位說明見 wave-lab/js/teach.js。
 * ex 是「帶你解題」：stem 對應題庫的應用題，lines 把解法拆成一行一問。
 */
(function () {
  const near = (a, b, e) => Math.abs(a - b) < (e || .001);
  Object.assign(WL.teach = WL.teach || {}, {
    // ───────── induct ─────────
    induct: { added: 1, steps: [
      { sec: '電會生磁', t: '打開電流', say: '中間是一條導線，我們從它的正上方往下看。旁邊擺了一圈小磁針，現在都指著北方。', set: { mode: 'wire', I: 0 }, see: [], ctl: ['I'],
        do: { text: '讓導線通上電流（調到「流向你 3 A」）。', test: l => l.p.I >= 3, tip: '把「導線的電流」往右拉到 3。' }, got: '磁針都轉了！電流會在周圍產生磁場，這是厄斯特發現的「電流磁效應」。', note: '電流會在周圍產生磁場。' },
      { t: '磁場長什麼樣子？', say: '磁針橘色的那一端，指的就是磁場的方向。一根一根看它們指向哪裡。', set: { mode: 'wire', I: 4 }, see: [], ctl: [],
        ask: { q: '這些磁針排成什麼樣子？', opts: [['都指向導線', '看最右邊那根，它指的是上方，不是導線。'], ['都指同一個方向', '比較左邊和右邊的磁針。'], ['繞著導線排成一圈一圈']], ans: 2 }, after: ['ring'], got: '磁場是一圈一圈繞著導線的。離導線越近，磁場越強。' },
      { key: 'right', t: '用右手記方向', say: '伸出右手比讚：大拇指指向電流的方向，其他四指彎的方向就是磁場方向。右下角的圖就是這個手勢。現在電流朝你流出來，所以把大拇指指向自己的臉，看四指往哪邊彎。', keep: true, set: { mode: 'wire', I: 4 }, see: ['ring', 'hand'], ctl: [],
        ask: { q: '四隻手指彎的方向是？', opts: [['順時針', '確定是右手嗎？大拇指要指向自己的臉。'], ['逆時針']], ans: 1 }, after: ['dir'], got: '逆時針，和畫面上磁針的方向一樣。這叫安培右手定則。', note: '右手定則：大拇指是電流，四指是磁場方向。' },
      { key: 'rev', t: '電流反過來', say: '記住現在是逆時針。如果電流反過來，往畫面裡面流呢？', keep: true, set: { mode: 'wire', I: 4 }, see: ['ring', 'dir'], ctl: ['I'],
        do: { text: '把電流調成「流入畫面 3 A」以上。', test: l => l.p.I <= -3, tip: '把滑桿往左拉，經過 0 再往左。' }, got: '每一根磁針都轉到相反方向，變成順時針。電流反向，磁場就反向。', note: '電流反向，磁場也反向。' },
      { sec: '磁會生電嗎', key: 'wind', t: '線圈是怎麼繞的？', say: '電線繞在透明圓筒上，兩個線頭 A、B 接到下面的檢流計。深色的線在圓筒前面，淺色的線在後面。', set: { mode: 'coil', x: -2.9 }, see: ['ab'], ctl: ['trace'], wait: { text: '按「沿著線走一次」，跟著黃色圓點，看它怎麼繞。', test: l => !!l.seen.traced },
        ask: { q: '這個線圈是用幾條電線做的？', opts: [['一條，連續繞了 5 圈'], ['5 條，各自圍成一圈', '再按一次。黃點從 A 走到 B，中間有斷掉嗎？']], ans: 0 }, got: '只有一條線，一圈接著一圈繞過去。所以電流可以從一端走到另一端。' },
      { t: '磁鐵放在線圈裡', say: '檢流計是檢查有沒有電流的儀器，指針會動就代表有電流。這裡沒有電池。現在強力磁鐵就放在線圈裡面，不動。', set: { mode: 'coil', x: 0 }, see: ['cur'], ctl: [],
        ask: { q: '看檢流計的指針，有電流嗎？', opts: [['有', '指針停在正中間，代表什麼？'], ['沒有']], ans: 1 }, got: '指針完全沒動。磁鐵再強，放著不動就沒有電流。' },
      { t: '把它拉出來', say: '那如果讓磁鐵動起來呢？眼睛看著指針。', keep: true, set: { mode: 'coil', x: 0 }, see: ['cur', 'say', 'mem'], ctl: ['out'], cmp: true,
        do: { text: '按「把磁鐵拉出來」。', test: l => !!(l.act && l.act.k === 'out' && l.act.done), tip: '按下後看指針，等它停下來。' }, got: '指針動了一下，磁鐵停下來它也回到中間。磁鐵「在動」的時候才有電流。' },
      { t: '慢慢推和快速推', say: '比較指針偏多少。虛線會留下指針剛才偏到最遠的地方。', set: { mode: 'coil', x: -2.9, spd: 'slow' }, see: ['say', 'mem'], ctl: ['spd', 'in'],
        rec: { id: 'i1', cols: ['動作', '指針'], rows: [['slow', '慢慢推', '偏一點點'], ['fast', '快速推', '偏很多']].map(([k, n, v]) => ({ name: `選「${k === 'slow' ? '慢慢動' : '快速動'}」，再把磁鐵推進去`, test: l => !!(l.act && l.act.done && l.act.k === 'in' && l.act.spd === k), vals: () => [n, v], def: [n, v] })) }, got: '動得越快，電流越大。' },
      { key: 'cond', t: '真正的條件是什麼？', say: '放著不動：沒有。推進去、拉出來：有。', keep: true, see: [], ctl: [], tab: 'i1',
        ask: { q: '什麼時候會有感應電流？', opts: [['只要線圈附近有磁鐵', '磁鐵放在裡面不動的時候，指針沒有動。'], ['穿過線圈的磁場「正在改變」的時候'], ['磁鐵碰到線圈的時候', '磁鐵從頭到尾都沒有碰到線圈。']], ans: 1 }, got: '關鍵是「改變」。這是法拉第發現的電磁感應，發電機和悠遊卡都靠它。', note: '穿過線圈的磁場改變，才會有感應電流；變得越快，電流越大。' },
      { sec: '電流往哪邊流', t: '記錄指針的方向', say: '線上的箭頭是電流的方向。指針偏左或偏右，代表電流往不同的方向走。', set: { mode: 'coil', x: -2.9, spd: 'fast' }, see: ['flow', 'say', 'mem'], ctl: ['pole', 'in', 'out'],
        rec: { id: 'i2', cols: ['動作', '指針偏向'], rows: [['N', 'in', 'N 極推進去', '右'], ['N', 'out', 'N 極拉出來', '左'], ['S', 'in', 'S 極推進去', '左']].map(([p, k, n, d]) => ({ name: n, test: l => !!(l.act && l.act.done && l.act.k === k && l.act.pole === p), vals: l => [n, l.act.sign > 0 ? '右' : '左'], def: [n, d] })) }, got: '推和拉的方向相反，換磁極也會相反。' },
      { key: 'lenz', t: '線圈的脾氣', say: '有電流的線圈，自己也會變成一個磁鐵。把磁鐵推進去，看線圈左邊出現什麼字母。', set: { mode: 'coil', x: -2.9, spd: 'slow' }, see: ['flow', 'face'], ctl: ['in'], wait: { text: '先按「把磁鐵推進線圈」，看線圈左上角的字母。', test: l => !!(l.act && l.act.k === 'in' && l.act.done) },
        ask: { q: 'N 極推進去的時候，線圈靠近磁鐵的那一面變成？', opts: [['N 極'], ['S 極', '按「把磁鐵推進線圈」，看線圈左上角出現的字母。']], ans: 0 }, after: ['force'], run: l => l.go('in'), got: '變成 N 極，N 對 N 互相排斥，好像在說「不要進來」。用右手檢查：四指順著箭頭繞，大拇指指的那一端就是 N 極。' },
      { t: '拉出來的時候呢？', say: '剛才推進去時是 N 極。拉出來會不會不一樣？', set: { mode: 'coil', x: 0, spd: 'slow' }, see: ['flow', 'face'], ctl: ['out'], wait: { text: '先按「把磁鐵拉出來」，看線圈左上角的字母。', test: l => !!(l.act && l.act.k === 'out' && l.act.done) },
        ask: { q: 'N 極拉走時，線圈那一面變成？', opts: [['N 極，把磁鐵推走', '看線圈左上角的字母。'], ['S 極，把磁鐵拉回來']], ans: 1 }, after: ['force'], run: l => l.go('out'), got: '變成 S 極，想把 N 極拉回來。線圈總是「阻止改變」：來的時候擋，走的時候留。這叫冷次定律。', note: '冷次定律：感應電流會阻止磁場的改變（來拒去留）。' },
      { t: '電能從哪裡來？', say: '推磁鐵進去時，線圈會把它往外推，所以你要多用一點力。', keep: true, set: { mode: 'coil', spd: 'fast' }, see: ['flow', 'face', 'force', 'cur'], ctl: ['in', 'out'],
        ask: { q: '線圈裡的電能是從哪裡來的？', opts: [['磁鐵裡面的電用出來了', '磁鐵裡沒有存電，用再多次磁鐵也不會沒電。'], ['你用力推磁鐵，給它的能量變成的'], ['憑空產生的', '能量不會憑空出現。']], ans: 1 }, got: '你花力氣推，能量就變成電能。發電廠也是用水或蒸汽去推動線圈和磁鐵。', note: '電磁感應把力學能變成電能。' },
    ], ex: { stem: '將磁鐵的 N 極朝下、由上方接近', title: '判斷線圈的磁極', set: { mode: 'coil', x: -2.9, spd: 'fast' }, see: [], after: ['face', 'force', 'say'], lines: [
      { q: 'N 極越來越近，穿過線圈的磁場？', opts: [['增加'], ['減少', '磁鐵靠得越近，磁場越強。'], ['不變', '磁鐵在動，磁場就在變。']], ans: 0, add: '穿過線圈的磁場在增加' },
      { q: '線圈想要「阻止改變」，所以它會？', opts: [['把磁鐵吸過來', '吸過來會讓磁場增加得更快。'], ['把磁鐵推開']], ans: 1, add: '線圈要推開磁鐵' },
      { q: '要推開上面來的 N 極，線圈上方應該是？', opts: [['N 極'], ['S 極', 'S 極和 N 極會互相吸引。']], ans: 0, add: '線圈上方是 N 極' }] } },

    // ───────── home ─────────
    home: { steps: [
      { sec: '串聯和並聯', t: '兩顆燈泡接成一條路', say: '兩顆燈泡接成一圈，電流只有一條路可以走，叫串聯。現在兩顆都亮著。', set: { mode: 'link', way: 'ser', one: true, two: true }, see: [], ctl: ['two'],
        do: { text: '把乙燈泡的開關關掉，看甲燈泡。', test: l => !l.p.two, tip: '按一下乙的開關。' }, got: '兩顆都熄了！路斷了一個地方，整條都不通。' },
      { key: 'par', t: '各走各的路', say: '改成並聯，每顆燈泡都有自己的一條路，直接接到電源。', set: { mode: 'link', way: 'par', one: true, two: true }, see: [], ctl: ['two'],
        do: { text: '再把乙燈泡關掉一次。', test: l => !l.p.two, tip: '按一下乙的開關。' }, got: '甲燈泡照樣亮。並聯的好處是互不影響。' },
      { t: '家裡用哪一種？', say: '想想看：你把電視關掉的時候，冰箱會停嗎？', keep: true, see: [], ctl: ['way', 'one', 'two'],
        ask: { q: '所以家裡的電器是？', opts: [['串聯', '串聯的話，關掉一個全部都會停。'], ['並聯']], ans: 1 }, got: '並聯。每個電器兩端的電壓都一樣，在台灣是 110 V。', note: '家裡的電器都是並聯，每個電器得到相同的電壓。' },
      { sec: '用了多少電流', key: 'ipv', t: '功率和電流', say: '電器上會標功率，單位是瓦特（W），代表每秒用掉多少能量。電壓單位是伏特（V），電流單位是安培（A）。電流 = 功率 ÷ 電壓。', set: { mode: 'house', a: false, b: false, c: false, d: false }, see: ['Ie'], ctl: ['d'],
        ask: { q: '檯燈 110 W，接在 110 V，電流是？', opts: [['1 A'], ['110 A', '要用除的：110 ÷ 110。'], ['0 A', '有用電就有電流。']], ans: 0 }, run: (l, S) => S.set({ d: true }), got: '110 ÷ 110 = 1 A。檯燈打開了，電流的數字就在電線旁邊。', note: '電流 ＝ 功率 ÷ 電壓：$I=\\frac{P}{V}$' },
      { t: '全部加起來', say: '並聯的電流，最後都會合到上面那條主線。', keep: true, set: { d: false }, see: ['Ie', 'PR', 'IR'], ctl: ['a', 'b', 'd'],
        do: { text: '打開吹風機和電熱水瓶，看總電流。', test: l => l.p.a && l.p.b && !l.p.c && !l.p.d, tip: '只開這兩個，其他先關掉。' }, got: '10.9 + 7.3 = 18.2 A。多開一台，就多一條路給電流走，總電阻變小，主線的電流就變大。', note: '並聯的電器越多，主線的總電流越大。' },
      { key: 'trip', t: '再開一台微波爐', say: '電線能承受的電流有限，太大會發熱、甚至起火。無熔絲開關超過 20 A 就會自動斷電。', keep: true, set: { a: true, b: true }, see: ['Ie', 'PR', 'IR', 'bar'], ctl: ['c'],
        do: { text: '打開微波爐，看會發生什麼事。', test: l => l.p.c, tip: '按一下微波爐。' }, got: '28.2 A，跳電了！它不是壞掉，是在保護你家。', note: '總電流超過上限，無熔絲開關就會跳開。' },
      { key: 'why', t: '跳電的原因', say: '再想清楚一次。', keep: true, set: { a: true, b: true, c: true }, see: ['PR', 'IR', 'bar'], ctl: [],
        ask: { q: '跳電是因為什麼太大？', opts: [['電壓', '電壓一直都是 110 V，沒有變。'], ['總電流'], ['單一電器的電流', '每一台都不到 20 A，問題是加起來。']], ans: 1 }, got: '是「總電流」太大。所以開關要裝在主線上，才看得到全部的電流。' },
      { key: 'cord', t: '延長線的危險', say: '如果吹風機、電熱水瓶和微波爐，都插在同一條延長線上。看電流要經過哪裡。', keep: true, set: { a: true, b: true, c: true, ext: true }, see: ['Ie'], ctl: [],
        ask: { q: '最可能的問題是？', opts: [['每個電器分到的電變少', '並聯時每個電器的電壓都一樣，照樣全力運作。'], ['所有電流都擠在同一條線上，會過熱']], ans: 1 }, got: '延長線的線通常比較細，更容易過熱起火。高功率的電器要分開插。', note: '高功率電器不要共用一條延長線。' },
    ], ex: { stem: '某 110V 插座迴路裝有 20A', title: '會不會跳電', set: { mode: 'house', a: true, b: true, c: true, d: false }, see: [], after: ['PR', 'IR', 'bar', 'Ie'], lines: [
      { q: '先把功率加起來：', opts: [['1200 + 800 + 1100 = 3100 W'], ['選最大的 1200 W', '三台同時用，全部都要算。']], ans: 0, add: '總功率 = 3100 W' },
      { q: '總電流是？', opts: [['3100 × 110', '電流 = 功率 ÷ 電壓。'], ['3100 ÷ 110 ≈ 28 A']], ans: 1, add: '總電流 = 3100 ÷ 110 ≈ 28 A' },
      { q: '和 20 A 比較：', opts: [['超過，會跳電'], ['沒超過，不會跳電', '28 比 20 大。']], ans: 0, add: '28 A ＞ 20 A，會跳電' }] } },

    // ───────── em ─────────
    em: { steps: [
      { sec: '電磁波怎麼來', t: '不動的電荷', say: '這是一顆帶電的粒子。它周圍的空間會對別的電荷出力，這叫電場，畫成紫色的線。', set: { mode: 'shake', mv: 'still' }, see: [], ctl: ['mv'],
        ask: { q: '它不動的時候，有波往外傳嗎？', opts: [['有', '看畫面，有東西一圈一圈往外跑嗎？'], ['沒有']], ans: 1 }, after: ['res'], got: '沒有。你也可以按「等速前進」看看，一樣沒有。' },
      { key: 'acc', t: '讓它來回振動', say: '振動的時候，速度一直在變，也就是有加速度。', keep: true, set: { mv: 'still' }, see: ['res'], ctl: ['mv'],
        do: { text: '讓電荷來回振動。', test: l => l.p.mv === 'shake', tip: '選「來回振動」，等一下。' }, got: '一圈一圈的波傳出去了，這就是電磁波。手機天線就是讓電子來回振動。', note: '電荷有加速度，才會發出電磁波。' },
      { key: 'chain', t: '電和磁互相產生', say: '你在電磁感應學過：變動的磁場會產生電流，也就是產生電場。馬克士威發現反過來也對。', keep: true, set: { mv: 'shake' }, see: ['res'], ctl: [],
        ask: { q: '反過來就是？', opts: [['變動的電場會產生磁場'], ['磁場會讓電荷消失', '他說的是電場和磁場之間的關係。']], ans: 0 }, got: '電生磁、磁又生電，兩個一直互相產生，就能一路往外傳，不需要任何介質。', note: '變動的電場和磁場互相產生，形成電磁波，不需要介質。' },
      { key: 'light', t: '驚人的巧合', say: '馬克士威用理論算出電磁波的速度，大約是每秒 30 萬公里。', keep: true, set: { mv: 'shake' }, see: ['res'], ctl: [],
        ask: { q: '當時已經有人量到一個一樣快的東西，是什麼？', opts: [['聲音', '聲音每秒只有約 340 公尺。'], ['光'], ['電子', '當時還沒發現電子。']], ans: 1 }, got: '和光速一模一樣！所以他推論：光就是一種電磁波。後來赫茲用實驗證實了電磁波存在。', note: '光是一種電磁波，真空中速率 $c=3\\times10^8$ m/s。' },
      { sec: '電磁波的大家族', key: 'spec', t: '眼睛只看得到一點點', say: '頻率就是每秒振動幾次，單位是赫茲（Hz）。把電磁波照頻率排開，變成下面這條長長的帶子。', set: { mode: 'spec', f: 7 }, see: ['name', 'names'], ctl: ['f'],
        do: { text: '拉動頻率，找到彩色的「可見光」。', test: l => l.band()[2] === '可見光', tip: '在紅外線和紫外線中間，那一段很窄，用 + − 按鈕比較好調。' }, got: '可見光只占一小段。左邊有無線電波、微波、紅外線，右邊有紫外線、X 射線、γ 射線。', note: '頻率由低到高：無線電波、微波、紅外線、可見光、紫外線、X 射線、γ 射線。' },
      { key: 'speed', t: '頻率高，波長呢？', say: '真空中，所有電磁波的速率都一樣。國中學過：波速 = 頻率 × 波長（v = fλ）。', was: true, keep: true, set: { f: 8 }, see: ['name', 'names', 'bR', 'lR', 'cR'], ctl: ['f'], wait: { text: '先把頻率調高，看波的樣子和下面的波長怎麼變。', test: l => l.p.f >= 11 },
        ask: { q: '頻率越高，波長就？', opts: [['越長', '速率固定，f 和 λ 相乘要一樣，一個變大另一個就要變小。拉拉看。'], ['越短'], ['不變', '拉動頻率，看波的樣子有沒有變。']], ans: 1 }, got: '頻率越高，波長越短。但跑得一樣快，X 射線不會比無線電波快。', note: '真空中速率都是 c；頻率越高，波長越短。' },
      { key: 'use', t: '不同的用途', say: '拉動頻率，看看每一段用在哪裡。', keep: true, set: { f: 8 }, see: ['name', 'use', 'names'], ctl: ['f'],
        do: { text: '找到可以「拍骨頭」的那一段。', test: l => l.band()[2] === 'X 射線', tip: '在紫外線的右邊。' }, got: 'X 射線穿透力強，可以穿過肌肉、被骨頭擋下來。' },
      { key: 'air', t: '大氣層的窗戶', say: '從太空來的電磁波，不是每一種都到得了地面。現在這個是 X 射線，被大氣擋住了。', keep: true, set: { f: 17, air: true }, see: ['name', 'names', 'res'], ctl: ['f'],
        do: { text: '拉動頻率，找一種到得了地面的電磁波。', test: l => l.through(), tip: '試試可見光或無線電波。' }, got: '主要是可見光和無線電波能穿過大氣。所以 X 射線望遠鏡要放到太空去。', note: '可見光和無線電波能穿過大氣。' },
      { sec: '繞過障礙物', key: 'gap', t: '波會轉彎', say: '從上往下看，每一條藍線是一個波峰，兩條線的間隔就是波長。現在開口是波長的 6 倍，波幾乎直直往前。', set: { mode: 'gap', a: 6 }, see: ['res'], ctl: ['a'],
        do: { text: '把開口縮小到和波長一樣大。', test: l => l.p.a === 1, tip: '拉到 1 倍。' }, got: '波往四面八方散開了，這叫繞射。開口（或障礙物）和波長差不多大時，繞射最明顯。', note: '開口和波長差不多大時，繞射最明顯。' },
      { t: '收音機和影子', say: '遇到大樓這種障礙物也一樣：波長要和它差不多大，才容易繞過去。無線電波的波長可以到好幾公尺以上，可見光的波長不到千分之一毫米。', keep: true, set: { a: 1 }, see: ['res'], ctl: ['a'],
        ask: { q: '哪一種比較容易繞過大樓？', opts: [['無線電波'], ['可見光', '大樓比可見光的波長大太多了，所以大樓才會有清楚的影子。']], ans: 0 }, got: '所以躲在大樓後面還收得到廣播，卻照不到太陽。' },
    ], ex: { stem: '地面天文台主要以「可見光」與「無線電波」', title: '望遠鏡為什麼要上太空', set: { mode: 'spec', f: 17, air: true }, see: ['name', 'res', 'names'], lines: [
      { q: '各種電磁波在太空中的速率？', opts: [['不同，所以地面來不及接收', '真空中速率都一樣。'], ['都一樣']], ans: 1, add: '速率都一樣，不是原因' },
      { q: '那差別在哪裡？', opts: [['能不能穿過大氣層'], ['天體只發出可見光', '天體會發出各種電磁波。']], ans: 0, add: '可見光、無線電波能穿過大氣；紅外線、X 射線多被吸收' }] } },

    // ───────── wave ─────────
    wave: { steps: [
      { sec: '波傳什麼', key: 'bead', t: '盯住一顆珠子', say: '水宮鳥在左邊上下甩繩子，波往右跑。傳波的東西叫「介質」，這裡的介質就是繩子。', set: { race: false }, see: ['tap'], ctl: [], slow: true,
        do: { text: '點一下繩子，把一顆珠子染成橘色。', test: l => l.seen.tap, tip: '直接點紫色的繩子。' }, got: '染好了，看它怎麼動。' },
      { t: '珠子有跟著跑嗎？', say: '橘色虛線是珠子原本的左右位置。', keep: true, see: ['bead'], ctl: [], slow: true,
        ask: { q: '珠子的運動是？', opts: [['跟著波往右移', '它有離開橘色虛線嗎？'], ['只在原地上下動']], ans: 1 }, got: '往右跑的是波形和能量，繩子本身留在原地。像這樣，振動的方向和波前進的方向垂直，叫橫波。', note: '波傳遞能量和波形，介質只在原地振動。' },
      { sec: '三個量', key: 'lam', t: '波長', say: '最高的地方叫波峰。相鄰兩個波峰的距離，叫波長，符號是 λ。畫面先停住，方便你量。', set: { race: false, stop: 2.5 }, see: ['ruler', 'lam'], ctl: [], slow: true,
        ask: { q: '用下面的尺看，波長是幾公尺？', opts: [['2 m', '那是波峰到波谷，只有一半。'], ['4 m'], ['8 m', '那是兩個波長。']], ans: 1 }, got: '從 1 公尺到 5 公尺，波長是 4 公尺。' },
      { key: 'T', t: '頻率和週期', say: '每秒甩幾次叫頻率 f，單位是赫茲（Hz）。甩一次要幾秒叫週期 T。', set: { race: false, f: 2 }, see: ['f'], ctl: [],
        ask: { q: '每秒甩 2 次，甩一次要幾秒？', opts: [['2 秒', '一秒就甩完 2 次了。'], ['0.5 秒']], ans: 1 }, got: 'T = 1 ÷ f = 1 ÷ 2 = 0.5 秒。', note: '週期和頻率互為倒數：$T=\\frac{1}{f}$' },
      { key: 'v', t: '波速', say: '現在每秒甩 1 次，一個波長是 4 公尺。黃線是波的最前面。畫面跑到第 1 秒會停住。', set: { race: false, stop: 1 }, see: ['front', 'ruler', 'clock'], ctl: ['go'],
        build: [
          { q: '1 秒後，波的最前面跑到哪裡？看下面的尺。', opts: [['1 m', '1 是秒數。看黃線對到尺上的哪一格。'], ['4 m'], ['8 m', '8 公尺是終點。看黃線停在哪裡。']], ans: 1, add: '每秒 1 個波長 → 1 × 4 = 4 m/s' },
          { q: '如果每秒甩 2 次，每個波長 2 m，1 秒會跑多遠？', opts: [['2 × 2 = 4 m'], ['2 m', '每秒跑出 2 個波長，每個 2 公尺。']], ans: 0, add: '每秒 2 個波長 → 2 × 2 = 4 m/s' },
          { q: '所以波速 v 等於？', opts: [['$f\\lambda$'], ['$\\frac{f}{\\lambda}$', '剛才是每秒幾個「乘」每個多長。']], ans: 0, add: '$v=f\\lambda$' }], got: '波速 = 頻率 × 波長。這個式子對水波、聲波、光都適用。', note: '波速 ＝ 頻率 × 波長：$v=f\\lambda$' },
      { t: '甩快一點', say: '繩子沒有換，只改甩的快慢。', set: { race: false }, see: ['f', 'lam', 'lamV'], ctl: ['f'],
        rec: { id: 'w1', cols: ['頻率', '波長'], rows: [1, 2, 4].map(f => ({ name: `頻率調到 ${f} Hz`, test: l => Math.abs(l.p.f - f) < .001, vals: l => [f + ' Hz', l.lam().toFixed(0) + ' m'], def: [f + ' Hz', 4 / f + ' m'] })) }, got: '頻率變大，波長變短。' },
      { key: 'medium', t: '什麼沒有變？', say: '一排一排看，把頻率和波長相乘，就是波速。', keep: true, set: { f: 4 }, see: ['f', 'lam'], ctl: [], tab: 'w1',
        ask: { q: '1 × 4、2 × 2、4 × 1 都是 4，表示？', opts: [['波速沒有變'], ['波速變快了', '相乘就是波速，都是 4。']], ans: 0 }, got: '波速由介質決定，頻率由波源決定。甩再快，波也不會跑得比較快。', note: '波速由介質決定，頻率由波源決定。' },
      { key: 'thick', t: '換成粗繩', say: '前面用的都是細繩，波速是 4 m/s，數字在下面。現在換一種介質試試。', was: true, set: { race: false }, see: ['front', 'v'], ctl: ['mu'],
        do: { text: '換成粗繩，看波速怎麼變。', test: l => l.p.mu === 'thick', tip: '按「粗繩」。' }, got: '波速從 4 變成 2 m/s，變慢了。波從細繩傳進粗繩時，頻率不變、波速變慢，所以波長變短。', note: '進入不同介質：頻率不變，波速和波長改變。' },
    ], ex: { stem: '某水波的週期為 $0.5$ s', title: '從週期求波速', set: { race: false, f: 2 }, see: ['f', 'lam'], lines: [
      { q: '週期 0.5 秒，頻率是？', opts: [['0.5 Hz', 'f = 1 ÷ T。'], ['2 Hz']], ans: 1, add: 'f = 1 ÷ 0.5 = 2 Hz' },
      { q: '波長 2 m，波速是？', opts: [['2 × 2 = 4 m/s'], ['2 ÷ 2 = 1 m/s', '$v=f\\lambda$，用乘的。']], ans: 0, add: 'v = 2 × 2 = 4 m/s' }] } },

    // ───────── refract ─────────
    refract: { steps: [
      { sec: '反射', key: 'normal', t: '角度從哪裡量', say: '光射到水面。跟水面垂直的虛線叫「法線」。畫面上有甲、乙兩個角，只有一個叫入射角。', set: { a: 35, from: 'top' }, see: ['q'], ctl: [],
        ask: { q: '猜猜看，物理課規定從哪裡量角度？', opts: [['從水面量，所以是乙', '乙是和水面的夾角。課本規定從垂直的虛線量。'], ['從法線量，所以是甲']], ans: 1 }, got: '甲才是入射角。入射角、反射角、折射角，全部從法線量。', note: '所有角度都從法線量起。' },
      { key: 'reflect', t: '反射的規則', say: '有一部分的光會彈回空氣裡，這叫反射。彈回去的光和法線的夾角，叫反射角（綠色）。', keep: true, set: { a: 35 }, see: ['a', 'r'], ctl: ['a'], wait: { text: '先改變入射角，看兩個角度的數字。', test: l => Math.abs(l.p.a - 35) >= 8 },
        ask: { q: '反射角和入射角的關係是？', opts: [['反射角永遠等於入射角'], ['反射角比較大', '看左右兩邊，像照鏡子一樣對稱。']], ans: 0 }, got: '這就是反射定律，鏡子和粗糙的紙都遵守。紙的表面凹凸不平，所以光往四面八方反射。', note: '反射角 ＝ 入射角。' },
      { sec: '折射', key: 'bend', t: '進到水裡會轉彎', say: '另一部分的光進到水裡，方向改變了，這叫折射。灰色虛線是沒有轉彎時原本的方向。', set: { a: 50, from: 'top' }, see: ['a', 'b', 'str'], ctl: [],
        ask: { q: '光線彎向哪一邊？', opts: [['靠近法線'], ['遠離法線', '折射角比 50° 小，表示離法線比較近。']], ans: 0 }, got: '折射角比入射角小，叫「偏向法線」。' },
      { key: 'slow', t: '為什麼會轉彎？', say: '想像一排人手牽手，斜斜地從柏油路走進沙灘。每一條線就是手牽手的一排人。看最先踩到沙子的是哪一邊。', keep: true, set: { a: 50, march: true }, see: [], ctl: [],
        ask: { q: '先踩到沙子的人走得比較慢，整排就會？', opts: [['轉彎'], ['繼續直走', '一邊慢、一邊快，隊伍會歪掉。']], ans: 0 }, got: '光也一樣：在水裡跑得比較慢，所以轉彎。變慢就偏向法線，變快就偏離法線。', note: '光變慢時偏向法線，變快時偏離法線。' },
      { key: 'f', t: '什麼沒有改變', say: '從水面下看，紅色的燈還是紅色。光束上白線的間隔就是波長，比一比水面上下。', keep: true, set: { march: false }, see: ['a', 'b'], ctl: [],
        ask: { q: '光進到水裡，哪一個不變？', opts: [['波速', '在水裡比較慢。'], ['波長', '頻率不變、波速變慢，波長就變短。'], ['頻率']], ans: 2 }, got: '頻率由波源決定，不會變。波速變慢，波長跟著變短。', note: '折射時頻率不變，波速和波長改變。' },
      { t: '改從水裡往上照', say: '這次光是從慢的地方到快的地方。', set: { a: 25, from: 'bot' }, see: ['a'], ctl: [],
        ask: { q: '折射角會比 25° 大還是小？', opts: [['大'], ['小', '從水到空氣是變快，要偏離法線。']], ans: 0 }, after: ['a', 'b'], got: '變快，偏離法線，折射角比較大。' },
      { key: 'tir', t: '角度再大一點', say: '現在入射角 25°，還有光跑出水面。入射角越大，折射角也越大，最後會貼著水面。', keep: true, set: { a: 25, from: 'bot' }, see: ['a', 'b', 'tir'], ctl: ['a'],
        do: { text: '加大入射角，讓光完全出不去。', test: l => l.calc().tir, tip: '拉到 49° 以上。' }, got: '光全部彈回水裡，叫全反射。光纖就是靠它把光關在裡面，傳到很遠的地方。', note: '從慢的介質到快的介質，角度夠大就會全反射。' },
      { key: 'debate', t: '光到底是什麼？', say: '牛頓說光是小粒子，惠更斯說光是波。兩種說法都能解釋反射。', set: { a: 50, from: 'top' }, see: ['a', 'b'], ctl: [],
        ask: { q: '要分出勝負，需要找到什麼現象？', opts: [['只有波才做得到的事'], ['光走直線', '粒子和波都能解釋直線前進。']], ans: 0 }, got: '關鍵就是「兩道光疊在一起反而變暗」。下一關的雙狹縫就會看到。', note: '微粒說與波動說之爭，由干涉實驗支持波動說。' },
    ], ex: { stem: '光線從水中以 $30^\\circ$ 入射角', title: '從水裡看出去', set: { a: 30, from: 'bot' }, see: ['a'], after: ['a', 'b'], lines: [
      { q: '光從水到空氣，速率變？', opts: [['快'], ['慢', '題目說光在空氣中較快。']], ans: 0, add: '水 → 空氣：變快' },
      { q: '變快會？', opts: [['偏向法線', '變慢才偏向法線。'], ['偏離法線']], ans: 1, add: '偏離法線，折射角大於 30°' },
      { q: '頻率呢？', opts: [['變高', '頻率由波源決定。'], ['不變']], ans: 1, add: '頻率不變' }] } },

    // ───────── fringe ─────────
    fringe: { steps: [
      { sec: '光加光', t: '先只開一條縫', say: '右邊是屏幕。現在下面那條縫被遮住了。', set: { cover: true, y: 0 }, see: [], ctl: [],
        ask: { q: '屏幕看起來？', opts: [['一片均勻的亮'], ['一條一條的', '再看一次屏幕，有暗的地方嗎？']], ans: 0 }, got: '只有一道光，整片都亮。' },
      { key: 'open', t: '再加一道光', say: '兩道光一起照，應該更亮吧？', keep: true, set: { cover: true }, see: [], ctl: ['cover'],
        do: { text: '打開下面那條縫。', test: l => !l.p.cover, tip: '關掉「遮住」的開關。' }, got: '出現了暗的條紋！有些地方加了一道光，反而變暗。' },
      { key: 'wave', t: '粒子做得到嗎？', say: '如果光是小粒子，兩道光就是兩倍的粒子。', keep: true, set: { cover: false }, see: [], ctl: [],
        ask: { q: '粒子越加越多，會變暗嗎？', opts: [['會', '沙子加沙子只會更多。'], ['不會，只有波才會互相抵消']], ans: 1 }, got: '所以楊氏的雙狹縫實驗，證明了光是一種波。', note: '暗紋代表光加光可以抵消，證明光有波動性。' },
      { sec: '亮和暗的條件', key: 'bright', t: '正中央為什麼亮？', say: '中央的 P 點，離兩條縫一樣遠。下面畫出兩個波到達 P 時的樣子。', set: { y: 0 }, see: ['rows'], ctl: [],
        ask: { q: '兩個波到達時，步調一樣嗎？', opts: [['一樣，波峰碰波峰'], ['相反，波峰碰波谷', '看下面「光 1」和「光 2」，高起來的地方對齊嗎？']], ans: 0 }, got: '波峰加波峰，變得更高，所以最亮。', note: '波峰碰波峰：加強，亮紋。' },
      { key: 'dark', t: '往上移一點', say: '離開中央，兩條路就不一樣長了。橘紅色標出來的，就是多走的那一段。', keep: true, set: { y: 0 }, see: ['rows', 'extra'], ctl: ['y'],
        do: { text: '慢慢把 P 往上移，直到兩個波一個在波峰、一個在波谷。', test: l => Math.abs(l.path() - .5) < .06, tip: '大約 1.5 mm 的地方。' }, got: '剛好多走半個波長，波峰碰波谷，互相抵消，變暗。', note: '波峰碰波谷：抵消，暗紋。' },
      { t: '再往上呢？', say: '繼續往上，會多走一整個波長。', keep: true, set: { y: 1.5 }, see: ['rows', 'extra', 'path'], ctl: ['y'],
        do: { text: '把 P 移到多走 1.00 個波長的地方。', test: l => Math.abs(l.path() - 1) < .04, tip: '大約 3.0 mm。' }, got: '又變亮了！因為剛好差一整個，步調又對上了。' },
      { key: 'rule', t: '整理規律', say: '多走的距離叫波程差。', keep: true, set: { y: 3 }, see: ['rows', 'path'], ctl: [],
        build: [
          { q: '波程差 0、1、2 個波長：', opts: [['亮紋'], ['暗紋', '差整數個，步調一樣。']], ans: 0, add: '波程差是整數倍 → 亮紋' },
          { q: '波程差 0.5、1.5、2.5 個波長：', opts: [['亮紋', '多半個，步調就相反。'], ['暗紋']], ans: 1, add: '多半個波長 → 暗紋' }], got: '看小數點後面就知道：.0 是亮，.5 是暗。', note: '波程差整數倍波長：亮紋；多半個波長：暗紋。' },
      { key: 'color', t: '換光的顏色', was: true, say: '光的波長很短，用奈米（nm）當單位。現在是綠光 530 nm。紅光的波長比較長。', set: { y: 0, nm: 530 }, see: ['dy'], ctl: ['nm'],
        do: { text: '把波長調到 700 nm（紅光），看條紋間距。', test: l => l.p.nm === 700, tip: '往右拉到底。' }, got: '條紋變寬了。波長越長，條紋間距越大。', note: '波長越長，條紋間距越大。' },
    ], ex: { stem: '雙狹縫實驗中，某點到兩狹縫', title: '亮還是暗', set: { y: 4.5 }, see: ['rows'], after: ['rows', 'path'], lines: [
      { q: '波程差是 1.5 個波長，是整數倍嗎？', opts: [['是', '1.5 不是整數。'], ['不是，多了半個']], ans: 1, add: '1.5 = 1 個波長 + 半個' },
      { q: '多半個波長，兩個波碰面時？', opts: [['波峰碰波谷，抵消'], ['波峰碰波峰，加強', '那是整數倍的時候。']], ans: 0, add: '抵消 → 暗紋' }] } },

    // ───────── doppler ─────────
    doppler: { steps: [
      { sec: '看見聲音', t: '停著的救護車', say: '每一個圈圈是一個波峰，從救護車往外擴散。相鄰兩圈的距離就是波長。', set: { u: 0 }, see: ['dimL', 'dimR'], ctl: [],
        ask: { q: '左邊和右邊的波長？', opts: [['一樣長'], ['左邊比較長', '比較兩邊的尺寸線。'], ['右邊比較長', '比較兩邊的尺寸線。']], ans: 0 }, got: '車子不動時，兩邊聽到的聲音一樣。', note: '波源不動時，四周收到的波長都一樣。' },
      { sec: '車子開動了', t: '讓車子往右開', say: '警報器還是用同樣的節奏發出聲音。', set: { u: 0 }, see: [], ctl: ['u'],
        do: { text: '把速度調到「向右 0.4 倍聲速」以上，看圈圈。', test: l => l.p.u >= .4, tip: '把滑桿往右拉。' }, got: '圈圈不再是同一個圓心，一邊擠、一邊鬆。' },
      { t: '哪一邊比較擠？', say: '車子正往右開。灰色的線，是車子不動時原本的波長，拿來比一比。', set: { u: .4 }, see: ['dimL', 'dimR', 'was'], ctl: [],
        ask: { q: '車子前方（右邊）的波長？', opts: [['變短'], ['變長', '看右邊：上面那條線，比灰色那條短還是長？'], ['沒有變', '看右邊：上面那條線，和灰色那條一樣長嗎？']], ans: 0 }, got: '前方的波被擠短，後方的波被拉長。' },
      { key: 'why', t: '為什麼會擠在一起？', say: '想一想：車子發出一圈波之後，自己也往前走了一段，才發出下一圈。', set: { u: .4 }, see: ['dimR'], ctl: [], slow: true,
        ask: { q: '所以下一圈的起點？', opts: [['離前一圈的右側比較近'], ['離前一圈的右側比較遠', '車子往右走，是靠近右側還是離開？'], ['在同一個地方', '車子有在動，起點會跟著動。']], ans: 0 }, got: '車子一直在追自己發出去的波，所以前方的間隔變小。後面剛好相反。', note: '波源往前追，前方波長變短；後方波長變長。' },
      { t: '開得越快呢？', say: '記錄三種速度下，左右兩邊的波長是原本的幾倍。', set: { u: 0 }, see: ['dimL', 'dimR', 'LL', 'LR'], ctl: ['u'],
        rec: { id: 'd1', cols: ['車速', '前方（右）', '後方（左）'], rows: [[0, '不動', '1.0', '1.0'], [.2, '0.2 倍聲速', '0.8', '1.2'], [.4, '0.4 倍聲速', '0.6', '1.4']].map(([u, n, a, b]) => ({ name: u ? `調到「向右 ${u} 倍聲速」` : '先讓車子不動', test: l => near(l.p.u, u, .01), vals: l => [n, l.lamF().toFixed(1), l.lamB().toFixed(1)], def: [n, a, b] })) }, got: '越快，前方越短、後方越長。' },
      { key: 'speed', t: '聲音跑得比較快嗎？', say: '盯住一個圈圈，看它往左和往右擴大，是不是一樣快。', set: { u: .4 }, see: [], ctl: [],
        ask: { q: '車子開得快，聲音在空氣中會跑得比較快嗎？', opts: [['會', '每個圈圈擴大的速度都一樣，跟車子無關。'], ['不會，聲速由空氣決定']], ans: 1 }, got: '波速由介質（空氣）決定。聲音是靠空氣一疏一密傳出去的，沒有空氣就沒有聲音。這種一疏一密的波，叫疏密波，也叫縱波。', note: '聲速由介質決定，和波源快慢無關。' },
      { key: 'f', t: '波長變短，音調會？', say: '音調的高低由頻率決定：頻率越高，聲音越尖。', keep: true, set: { u: .4 }, see: ['dimR'], ctl: [],
        build: [
          { q: '波速、頻率、波長的關係是？', opts: [['$v=f\\lambda$'], ['$v=\\frac{f}{\\lambda}$', '每秒 f 個波，每個長 λ，要用乘的。']], ans: 0, add: '$v=f\\lambda$' },
          { q: '在前方，波速 v 不變，λ 變短，所以 f？', opts: [['變低', '兩個數乘起來要一樣，一個變小，另一個就要變大。'], ['變高']], ans: 1, add: '前方：λ 變短 → f 變高' },
          { q: '在後方，λ 變長，所以 f？', opts: [['變低'], ['變高', '兩個數乘起來要一樣。']], ans: 0, add: '後方：λ 變長 → f 變低' }],
        got: '前方的人聽到比較尖的聲音，後方的人聽到比較低的聲音。這就是都卜勒效應。', note: '接近時頻率變高，遠離時頻率變低。' },
      { t: '讓它從你面前開過', say: '水宮鳥站在路邊。看音調的高低，也可以打開聲音聽聽看。', set: { mode: 'pass' }, see: ['tone'], ctl: ['sound'], cmp: true, init: l => { l.seen.pass = false; },
        do: { text: '等救護車從左邊開到右邊，完整通過一次。', test: l => l.seen.pass, tip: '等幾秒就好。橘色圓點是你聽到的音調，黑線是車子不動時原本的音調。' }, got: '開過來時比原本高，經過的一瞬間降下來，開走時比原本低。警報器自己從頭到尾都沒有變。' },
      { sec: '換你動', t: '先站著不動', say: '這次車子停著，換你動。先看原本的樣子：你站著不動，每碰到一個圈圈，下面就記一條線。', set: { mode: 'walk', walk: 'no' }, see: [], ctl: ['again'],
        do: { text: '等它數完，看你碰到幾個波。', test: l => l.counted('no'), tip: '等幾秒就好。想重看就按「再數一次」。' }, got: '8 個。先記住它，這就是「原本」的音調。' },
      { t: '換你朝車子跑', say: '車子還是停著，時間也一樣長。', keep: true, set: { mode: 'walk', walk: 'no' }, see: [], ctl: ['walk', 'again'], init: l => l.fill(['no']),
        do: { text: '按「朝車子跑」，等它數完，再和上面那一排比。', test: l => l.p.walk === 'to' && l.counted('to'), tip: '按下面的「朝車子跑」。' }, got: '10 個，比站著不動時多 2 個。你往前跑，會更早碰到下一個圈圈。' },
      { key: 'rel', t: '所以聽起來？', say: '同樣的時間碰到比較多波，就是頻率變高。', keep: true, set: { mode: 'walk', walk: 'to' }, see: [], ctl: ['again'], init: l => l.fill(['no']),
        ask: { q: '和站著不動比，朝車子跑時聽到的音調？', opts: [['變高'], ['沒有變，因為車子沒動', '比一比兩排：8 個變成 10 個，碰到的次數有變。'], ['變低', '頻率變高的時候，聲音是比較尖還是比較低？']], ans: 0 }, got: '車子沒動，音調還是變高了。重點是你們有沒有互相接近。' },
      { t: '那如果跑走呢？', say: '這次往反方向跑，離開車子。', keep: true, set: { mode: 'walk', walk: 'to' }, see: [], ctl: ['walk', 'again'], init: l => l.fill(['no', 'to']),
        do: { text: '按「離開車子」，等它數完，三排一起比。', test: l => l.p.walk === 'away' && l.counted('away'), tip: '按下面的「離開車子」。' }, got: '只碰到 6 個，比原本少 2 個，所以音調變低。', note: '不管是車子動還是你動：互相接近，音調變高；互相遠離，音調變低。' },
      { sec: '用在星星上', key: 'red', t: '光也會這樣', say: '光也是波。把星光分成彩虹，會看到幾條黑線，每種元素的黑線都在固定位置（第 6 章會學為什麼）。上面是實驗室量到的，下面是從星系收到的。', set: { mode: 'star', z: 0 }, see: [], ctl: ['z'],
        do: { text: '讓星系「遠離我們」，看黑線往哪邊移。', test: l => l.p.z >= .05, tip: '把「星系的運動」往右拉。' }, got: '黑線往波長長的紅色那邊移，叫做「紅移」。和救護車開走時波長變長一樣。', note: '遠離時光的波長變長，稱為紅移。' },
      { t: '宇宙的線索', say: '天文學家發現，幾乎所有遙遠星系的光都有紅移。', keep: true, set: { mode: 'star', z: .08 }, see: [], ctl: [],
        ask: { q: '這代表什麼？', opts: [['遙遠的星系都在離我們遠去'], ['遙遠的星系都是紅色的', '看的是黑線的「位置」有沒有移動，不是顏色。'], ['光在太空中變慢了', '光在真空中的速率不會變，變的是波長。']], ans: 0 }, got: '大家都在互相遠離，所以科學家推論宇宙正在膨脹。' },
    ], ex: { stem: '超音波血流計以固定頻率', title: '用聲音量血流', set: { u: .4 }, see: ['dimR'], lines: [
      { q: '紅血球「迎向」探頭，代表兩者正在？', opts: [['互相接近'], ['互相遠離', '迎向就是朝著對方過來。']], ans: 0, add: '紅血球和探頭互相接近' },
      { q: '接近的時候，收到的波長會？', opts: [['變長', '想想救護車的前方。'], ['變短']], ans: 1, add: '波長變短' },
      { q: '所以收到的頻率會？', opts: [['升高'], ['降低', '波速不變，波長變短，頻率要變高。']], ans: 0, add: '頻率升高' }] } },
  });
})();
;
/* js/teach/ch5.js */
/*
 * 第 5 章 能量：逐步教學。一個物件就是一步，一步只教一件事；欄位說明見 wave-lab/js/teach.js。
 * ex 是「帶你解題」：stem 對應題庫的應用題，lines 把解法拆成一行一問。
 */
(function () {
  const near = (a, b, e) => Math.abs(a - b) < (e || .001);
  Object.assign(WL.teach = WL.teach || {}, {
    // ───────── energy ─────────
    energy: { steps: [
      { sec: '給東西能量', t: '撐住一個箱子', say: '箱子的質量是 2 kg。地球對每 1 kg 的東西，大約用 10 N 的力往下拉。', set: { mode: 'lift', m: 2, d: 0 }, see: [], ctl: [],
        ask: { q: '要用多大的力往上，才撐得住它？', opts: [['2 N', '2 是質量（kg）。每 1 kg 要 10 N。'], ['20 N'], ['10 N', '那是撐住 1 kg 的力。']], ans: 1 }, after: ['Fl'], got: '2 × 10 = 20 N。重量 = mg，g 是 10 m/s²。' },
      { key: 'W', t: '抬高 1 公尺', say: '用這 20 N 的力，把箱子往上抬。', keep: true, set: { mode: 'lift', m: 2, d: 0 }, see: ['Fl', 'Wb'], ctl: ['d'],
        do: { text: '把箱子抬高 1 m，看你給了它多少能量。', test: l => l.p.d === 1, tip: '把「抬高多少」調到 1.0 m。' }, got: '20 N × 1 m = 20 J。「力 × 沿著力的方向走的距離」叫做功，單位是焦耳（J）。', note: '功 $W=F\\Delta x$：把能量交給物體。' },
      { key: 'mgh', t: '寫成公式', say: '箱子被抬高後，能量存在它的高度裡，叫重力位能。', set: { mode: 'lift', m: 2, d: 3 }, see: ['Fl'], ctl: [],
        build: [
          { q: '抬高 3 m，給了多少能量？', opts: [['20 + 3 = 23 J', '功是力「乘」距離。'], ['20 × 3 = 60 J']], ans: 1, add: '20 × 3 = 60 J' },
          { q: '20 N 是從哪裡來的？', opts: [['m × g'], ['m × h', 'h 是高度。20 = 2 × 10。']], ans: 0, add: '力 = mg' },
          { q: '所以抬高 h，位能是？', opts: [['$mgh$'], ['$\\frac{mg}{h}$', '抬得越高，能量應該越多。'], ['$mg+h$', '力和距離要相乘。']], ans: 0, add: '重力位能 $E_p=mgh$' }],
        got: '東西越重、放得越高，存的能量越多。', note: '重力位能 $E_p=mgh$' },
      { key: 'perp', t: '提著箱子走路', say: '你提著箱子，手往上用力 20 N，然後「水平」走了 3 m。箱子的高度沒有變。', set: { mode: 'lift', m: 2, d: 1, walk: true }, see: ['Fl'], ctl: [],
        ask: { q: '往上的這個力，有沒有對箱子作功？', opts: [['有，20 × 3 = 60 J', '箱子有變高嗎？位能有增加嗎？'], ['沒有']], ans: 1 }, got: '力往上，移動卻是水平的，兩個方向垂直，所以不作功。箱子的能量也沒有增加。', note: '力和移動方向垂直時，不作功。' },
      { sec: '位能變成動能', t: '從坡上滑下來', say: '光滑的軌道，水宮鳥和滑板共 2 kg，從 4 m 高的地方出發。', set: { h: 4, m: 2, stop: 'top' }, see: ['bars'], ctl: ['stop'],
        rec: { id: 'e1', cols: ['位置', '位能', '動能'], rows: [['top', '起點', '80 J', '0 J'], ['mid', '一半高', '40 J', '40 J'], ['low', '最低點', '0 J', '80 J']].map(([k, n, a, b]) => ({ name: `讓水宮鳥停在「${n}」`, test: l => l.p.stop === k, vals: l => [n, l.Ep().toFixed(0) + ' J', l.Ek().toFixed(0) + ' J'], def: [n, a, b] })) }, got: '位能越來越少，動能越來越多。' },
      { key: 'sum', t: '把兩個加起來', say: '看表格，把每一列的位能和動能相加。', keep: true, set: { h: 4, m: 2, stop: 'mid' }, see: ['bars'], ctl: [], tab: 'e1',
        ask: { q: '加起來有什麼規律？', opts: [['越來越少', '80 + 0、40 + 40、0 + 80，各是多少？'], ['每次都是 80 J'], ['越來越多', '80 + 0、40 + 40、0 + 80，各是多少？']], ans: 1 }, after: ['sum'], got: '總共一直是 80 J。位能只是「換成」動能，沒有不見。這叫力學能守恆。', note: '沒有摩擦時，位能 + 動能 = 固定值（力學能守恆）。' },
      { key: 'v', t: '算出底部的速率', say: '動能的公式是 $E_k=\\frac{1}{2}mv^2$。這次從 3.2 m 高出發。', set: { h: 3.2, m: 2, stop: 'low' }, see: ['bars'], ctl: [],
        build: [
          { q: '到最低點時，原本的位能全部變成動能。寫成算式：', opts: [['$mgh=\\frac{1}{2}mv^2$'], ['$mgh+\\frac{1}{2}mv^2=0$', '是「變成」，所以兩個相等。']], ans: 0, add: '$mgh=\\frac{1}{2}mv^2$' },
          { q: '兩邊都有 m，可以？', opts: [['約掉'], ['相加', '等號兩邊同時除以 m，它就消失了。']], ans: 0, add: '$gh=\\frac{1}{2}v^2$' },
          { q: '兩邊同乘 2：', opts: [['$v^2=2gh$'], ['$v^2=\\frac{gh}{2}$', '右邊的二分之一乘以 2 會變成 1，左邊變 2gh。']], ans: 0, add: '$v^2=2gh$' },
          { q: '代入 g = 10、h = 3.2：', opts: [['$v^2=64$，v = 8 m/s'], ['$v^2=64$，v = 64 m/s', '還要開根號：什麼數的平方是 64？'], ['$v^2=32$', '別忘了前面的 2。']], ans: 0, add: '$v=\\sqrt{64}=8\\,\\mathrm{m/s}$' }],
        after: ['vR'], got: '實驗台的讀數也是 8.0 m/s。注意到了嗎？質量 m 被約掉了。', note: '從高度 h 滑到底：$v=\\sqrt{2gh}$' },
      { key: 'mass', t: '重的人真的沒比較快？', say: '用實驗確認：高度都是 3.2 m，換不同的質量。', set: { h: 3.2, m: 1, stop: 'low' }, see: ['bars', 'vR'], ctl: ['m'], cmp: true,
        rec: { id: 'e2', cols: ['質量', '底部速率'], rows: [1, 4].map(m => ({ name: `把質量調到 ${m} kg`, test: l => l.p.m === m, vals: l => [m + ' kg', l.speed().toFixed(1) + ' m/s'], def: [m + ' kg', '8.0 m/s'] })) }, got: '一樣快！重的人位能多，但要推動的質量也多，剛好抵消。' },
      { sec: '能量會不會不見', t: '衝到另一邊', say: '放手讓水宮鳥一直滑。藍色虛線是出發的高度。', set: { h: 4, m: 2, stop: 'run' }, see: ['lv'], ctl: ['go'], wait: { text: '先看牠衝到右邊最高的地方，再回答。', test: l => l.best() > 3.9 },
        ask: { q: '沒有摩擦時，水宮鳥會衝到另一邊的？', opts: [['比出發點高', '能量沒有增加，不可能更高。'], ['和出發點一樣高'], ['只有一半高', '能量沒有減少，看它碰到藍色虛線了嗎？']], ans: 1 }, got: '一樣高，然後再滑回來，永遠不會停。' },
      { t: '打開摩擦', say: '真實的軌道都有摩擦。多了一根紅色的長條。', set: { h: 4, m: 2, stop: 'run' }, see: ['lv', 'bars', 'ht', 'sum'], ctl: ['fric', 'go'],
        do: { text: '打開「軌道有摩擦」，看三根長條怎麼變。', test: l => l.p.fric && l.heat() > 25, tip: '打開開關後，等水宮鳥來回幾次。' }, got: '越滑越低，位能和動能都變少，紅色的「熱」越來越多。' },
      { key: 'heat', t: '能量去哪了？', say: '看黑色虛線：三根長條加起來的總和。', keep: true, set: { h: 4, m: 2, stop: 'run', fric: true }, see: ['lv', 'bars', 'ht', 'sum'], ctl: ['go'],
        ask: { q: '少掉的位能和動能？', opts: [['消失了', '看紅色那根，它正在變多。'], ['變成熱，總和還是 80 J'], ['被水宮鳥吸收了', '看紅色那根，它代表什麼？']], ans: 1 }, got: '有摩擦時「力學能」會減少，但加上熱，「總能量」永遠不變。', note: '有摩擦時力學能減少，變成熱；總能量永遠守恆。' },
    ], ex: { stem: '質量 $2$ kg 的物體自高 $5$ m 處', title: '從光滑斜面滑下', set: { h: 5, m: 2, stop: 'low' }, see: ['bars'], after: ['bars', 'vR'], lines: [
      { q: '斜面「光滑」，代表？', opts: [['沒有摩擦，力學能守恆'], ['物體不會加速', '光滑是沒有摩擦，重力還是會讓它加速。']], ans: 0, add: '力學能守恆' },
      { q: '位能全部變成動能：', opts: [['$mgh=\\frac{1}{2}mv^2$'], ['$mgh=mv$', '動能是 ½mv²。']], ans: 0, add: '$mgh=\\frac{1}{2}mv^2$' },
      { q: '質量約掉，代入 g = 10、h = 5：', opts: [['$v^2=2\\times10\\times5$'], ['$v^2=10\\times5$', '少了一個 2：v² = 2gh。'], ['$v^2=2\\times2\\times10\\times5$', '質量已經約掉了，不用再乘。']], ans: 0, add: '$v^2=2\\times10\\times5=100$' },
      { q: '最後開根號：', opts: [['50 m/s', '開根號不是除以 2。'], ['10 m/s']], ans: 1, add: '$v=10\\,\\mathrm{m/s}$' }] } },

    // ───────── heat ─────────
    heat: { steps: [
      { sec: '一樣的熱，不一樣的溫度', t: '同時加熱水和鐵', say: '水和鐵都是 100 公克，一開始都是 20 °C。給它們一樣多的熱。熱量的單位是卡（cal）。', set: { mode: 'warm', Q: 0 }, see: ['th'], ctl: ['Q'],
        do: { text: '各給 300 卡的熱，看誰比較燙。', test: l => l.p.Q === 300, tip: '把「給的熱量」拉到 300。' }, got: '水只升高 3 度，鐵卻升高了 27 度！' },
      { key: 's', t: '誰比較難加熱？', say: '讓 1 公克的東西升高 1 °C 需要的熱量，叫比熱。', keep: true, set: { Q: 300 }, see: ['th'], ctl: [],
        ask: { q: '誰的比熱比較大？', opts: [['水'], ['鐵', '鐵很容易就變燙，表示它需要的熱量比較少。']], ans: 0 }, got: '水。比熱大的東西，溫度難升也難降，所以海邊的氣溫變化比較小。', note: '比熱大：吸收同樣的熱，溫度變化比較小。' },
      { t: '水要多少熱？', say: '這次只看水：給多少熱，溫度升高幾度？', set: { mode: 'warm', Q: 0 }, see: ['th', 'wR'], ctl: ['Q'],
        rec: { id: 'h1', cols: ['熱量', '水升高'], rows: [100, 200, 400].map(Q => ({ name: `給 ${Q} 卡`, test: l => l.p.Q === Q, vals: l => [Q + ' cal', l.dW() + ' °C'], def: [Q + ' cal', Q / 100 + ' °C'] })) }, got: '熱量幾倍，升高的溫度就幾倍。' },
      { key: 'Q', t: '寫成公式', say: '100 公克的水升高 4 °C，要 400 卡。水的比熱是 1：讓 1 公克的水升高 1 °C，剛好要 1 卡。', keep: true, set: { Q: 400 }, see: ['th'], ctl: [], tab: 'h1',
        build: [
          { q: '質量變 2 倍，需要的熱量？', opts: [['變 2 倍'], ['不變', '兩倍的水，當然要兩倍的火。']], ans: 0, add: '質量越大，要越多熱' },
          { q: '熱量 Q 等於？', opts: [['質量 × 比熱 × 溫度變化'], ['質量 + 比熱 + 溫度變化', '每一項變 2 倍，Q 就變 2 倍，所以要用乘的。']], ans: 0, add: '$Q=ms\\Delta T$' },
          { q: '用 400 卡檢查：', opts: [['100 × 1 × 4 = 400'], ['100 × 1 × 24 = 2400', 'ΔT 是「升高多少」，不是最後的溫度。']], ans: 0, add: '100 × 1 × 4 = 400 cal ✓' }],
        got: 'Q 是熱量、m 是質量、s 是比熱。ΔT 是溫度的「變化量」，不是最後的溫度。', note: '熱量 ＝ 質量 × 比熱 × 溫度變化：$Q=ms\\Delta T$' },
      { sec: '熱往哪裡流', key: 'eq', t: '熱鐵塊丟進冷水', say: '鐵塊 80 °C，水 20 °C，兩個都是 100 公克。把鐵塊放進水裡。', set: { mode: 'mix' }, see: ['th', 'q'], ctl: ['go'],
        do: { text: '按按鈕，看兩邊的溫度。', test: l => l.done(), tip: '按下後等 4 秒。' }, got: '熱從高溫流向低溫，直到兩邊一樣，都變成 26 °C，叫熱平衡。', note: '熱由高溫流向低溫，直到溫度相同（熱平衡）。' },
      { t: '為什麼不是中間的 50 °C？', say: '80 和 20 的中間是 50，結果卻只有 26 °C。', keep: true, see: ['th'], ctl: [],
        ask: { q: '因為？', opts: [['鐵塊的熱消失了', '能量不會消失。鐵塊放出的熱，剛好等於水吸收的熱。'], ['水的比熱大，吸了很多熱才升高一點點']], ans: 1 }, got: '鐵塊放出的熱 = 水吸收的熱，但水比較難升溫。' },
      { sec: '溫度到底是什麼', key: 'gas', t: '放大看氣體', say: '密閉的盒子裡，氣體分子一直在亂跑。', set: { mode: 'gas', c: 27 }, see: [], ctl: ['c'],
        do: { text: '把溫度加到 400 °C 以上，看分子怎麼變。', test: l => l.p.c >= 400, tip: '往右拉。' }, got: '溫度越高，分子跑越快。溫度量的就是分子運動的激烈程度。', note: '溫度越高，分子的平均動能越大。' },
      { key: 'K', t: '絕對溫度', say: '分子不可能比「完全不動」更慢，所以溫度有最低點，大約是 −273 °C。從這裡開始算的溫度叫絕對溫度，單位是 K。', keep: true, set: { c: 27 }, see: ['cR'], ctl: [],
        ask: { q: '27 °C 是幾 K？', opts: [['300 K'], ['−246 K', '是加 273，不是減。'], ['27 K', '要加上 273。']], ans: 0 }, after: ['KR'], got: '27 + 273 = 300 K。攝氏溫度加 273，就是絕對溫度。', note: '絕對溫度：$T(\\mathrm{K})=t(^\\circ\\mathrm{C})+273$' },
      { key: 'ke', t: '27 °C 變 54 °C，是兩倍嗎？', was: true, say: '橘色長條是分子的平均動能，虛線是 27 °C 時原本的高度。滑桿一格是 10 度，我們調到 57 °C，比 54 °C 還多一點。', keep: true, set: { c: 27 }, see: ['cR', 'KR', 'ke'], ctl: ['c'],
        do: { text: '調到 57 °C，看平均動能變幾倍。', test: l => l.p.c === 57, tip: '用 + 按鈕，按 3 下。' }, got: '只有 1.10 倍，不是 2 倍。因為要用絕對溫度比：330 ÷ 300 = 1.1。', note: '氣體分子的平均動能和「絕對溫度」成正比，比倍數前要先換成 K。' },
      { t: '固態、液態、氣態', say: '同一種粒子，溫度越高，越能掙脫彼此的拉力。', set: { mode: 'state', st: 'solid' }, see: [], ctl: ['st'],
        do: { text: '固態、液態、氣態都按一次，比較粒子怎麼動。', test: l => l.saw() === 3, tip: '三個按鈕都要按過。' }, got: '固態在原地振動，液態可以流動，氣態自由飛行。粒子本身沒有變。', note: '三態的粒子相同，差在彼此的拉力和活動空間。' },
    ], ex: { stem: '將 $100$ g 的水', title: '燒水要多少熱', set: { mode: 'warm', Q: 600 }, see: ['th'], lines: [
      { q: 'ΔT 是多少？', opts: [['80 °C', '是「變化」：從 20 到 80。'], ['60 °C']], ans: 1, add: 'ΔT = 80 − 20 = 60 °C' },
      { q: '代入 $Q=ms\\Delta T$：', opts: [['100 × 1 × 60 = 6000 cal'], ['100 + 1 + 60', '三個要相乘。']], ans: 0, add: 'Q = 100 × 1 × 60 = 6000 cal' }] } },

    // ───────── eff ─────────
    eff: { steps: [
      { sec: '能量去哪了', t: '輸入 100，得到多少？', say: '一台機器輸入 100 J 的能量。橘色是有用的，紅色是變成熱散掉的。', set: { mode: 'one', e1: 40 }, see: ['num'], ctl: [],
        ask: { q: '有用的 40 J，加上廢熱 60 J，總共是？', opts: [['100 J'], ['40 J', '廢熱也是能量，要一起算。']], ans: 0 }, got: '能量沒有不見，總共還是 100 J，只是有一部分變成很難再利用的熱。', note: '能量守恆：有用的輸出 ＋ 廢熱 ＝ 輸入。' },
      { key: 'eta', t: '效率', say: '「有用的」占全部的多少，叫做效率。', keep: true, set: { e1: 40 }, see: ['num'], ctl: [],
        build: [
          { q: '效率怎麼算？', opts: [['有用的輸出 ÷ 總輸入'], ['廢熱 ÷ 總輸入', '那是浪費掉的比例。']], ans: 0, add: '效率 = 有用的輸出 ÷ 總輸入' },
          { q: '這台機器的效率是？', opts: [['60%', '60 是廢熱。'], ['40%']], ans: 1, add: '40 ÷ 100 = 40%' }], got: '效率越高，浪費越少。', note: '效率 ＝ 有用的輸出 ÷ 總輸入 × 100%。' },
      { t: '效率能到 100% 嗎？', say: '引擎、火力發電廠都是把熱變成動力，這種機器叫「熱機」。真實的機器都有摩擦、會發熱。', keep: true, set: { e1: 90 }, see: ['num', 'oR', 'eR'], ctl: ['e1'],
        ask: { q: '把熱完全變成有用的能量，而且沒有任何廢熱，做得到嗎？', opts: [['技術夠好就可以', '這是自然的規律，不是技術問題。'], ['做不到']], ans: 1 }, got: '熱機的效率永遠小於 100%。滑桿可以拉到 100，但那只是想像。', note: '熱機的效率一定小於 100%。' },
      { sec: '一次又一次轉換', key: 'two', t: '兩次轉換', say: '發電廠要先把燃料變成機械能，再變成電能。兩次的效率都是 50%。', set: { mode: 'two', e1: 50, e2: 50 }, see: [], ctl: [],
        ask: { q: '100 J 的燃料，最後得到多少電？', opts: [['50 J', '第一次剩 50 J，第二次又要再打 5 折。'], ['25 J'], ['100 J', '50% + 50% 不是 100%，要一次一次算。']], ans: 1 }, after: ['num', 'oR', 'eR'], got: '100 → 50 → 25。總效率是相乘：0.5 × 0.5 = 0.25。', note: '多次轉換的總效率是各次效率「相乘」。' },
      { key: 'pump', t: '抽水蓄能', say: '晚上用電的人少，叫離峰；白天用電的人多，叫尖峰。用離峰多出來的電把水抽上山，尖峰再放下來發電。假設兩次效率都是 90%。', set: { mode: 'pump', e1: 90, e2: 90 }, see: ['num', 'oR', 'eR'], ctl: [],
        ask: { q: '這樣做，最後的電變多了嗎？', opts: [['變多了', '放進去 100 J，出來多少？'], ['變少了，但可以移到需要的時候用']], ans: 1 }, got: '100 J 只剩 81 J。它不會創造能量，但能把用不完的電「存」起來，等尖峰再用。', note: '抽蓄發電不會創造能量，總效率小於 1。' },
      { sec: '熱自己往哪走', key: 'law2', t: '放著不管', say: '左邊 30 °C、右邊 20 °C，放在一起。', set: { mode: 'cool', on: false }, see: ['lbl'], ctl: [],
        do: { text: '等一下，看溫度怎麼變。', test: l => l.gap() >= .98, tip: '等 5 秒。' }, got: '熱自己從熱的流到冷的，直到一樣溫。從來不會自己反過來流。這就是「熱力學第二定律」。', note: '熱不會自己從低溫流到高溫。' },
      { t: '那冰箱呢？', say: '右邊是冰箱裡面，左邊是外面的廚房。現在還沒插電，裡外一樣溫。', keep: true, set: { fridge: true }, see: ['lbl'], ctl: ['on'],
        do: { text: '接上電，看熱往哪邊走。', test: l => l.p.on && l.gap() < .2, tip: '打開開關等一下。' }, got: '裡面變冷、外面變熱。熱可以從冷的地方搬到熱的地方，但要「用電」去搬。不是自己發生的，所以沒有違反規律。' },
      { key: 'degrade', t: '為什麼要省能源？', say: '能量明明守恆，永遠不會少。', set: { mode: 'one', e1: 40 }, see: ['num'], ctl: [],
        ask: { q: '那為什麼還要省能源？', opts: [['因為能量會越用越少', '總量不會變。看看廢熱去哪了。'], ['因為能量會變成散開的廢熱，很難再利用']], ans: 1 }, got: '這叫能量退化：總量不變，但「好用的能量」越來越少。', note: '能量退化：總量不變，但越來越多變成難利用的廢熱。' },
    ], ex: { stem: '某火力發電廠每秒輸入化學能', title: '發電廠的效率', set: { mode: 'one', e1: 40 }, see: [], after: ['num', 'eR'], lines: [
      { q: '效率怎麼算？', opts: [['輸出 ÷ 輸入'], ['輸入 ÷ 輸出', '這樣會超過 100%。']], ans: 0, add: '效率 = 輸出 ÷ 輸入' },
      { q: '代入數字：', opts: [['$\\frac{2\\times10^9}{5\\times10^9}=40\\%$'], ['$\\frac{5\\times10^9}{2\\times10^9}=250\\%$', '效率不可能超過 100%。']], ans: 0, add: '$\\frac{2\\times10^9}{5\\times10^9}=0.4=40\\%$' }] } },

    // ───────── nuke ─────────
    nuke: { steps: [
      { sec: '把原子核打破', key: 'fis', t: '用中子撞鈾', say: '鈾的原子核很大、很不穩定。拿一顆中子撞它。', set: { mode: 'fis' }, see: ['lbl', 'en'], ctl: ['go'],
        do: { text: '射入一顆中子，看鈾變成什麼。', test: l => l.done(), tip: '按下按鈕，等兩三秒。' }, got: '裂成兩個比較輕的原子核，又放出幾顆中子，還有很大的能量。這叫核分裂。', note: '核分裂：重原子核裂成較輕的原子核，放出中子和能量。' },
      { key: 'mass', t: '秤秤看', say: '下面有一台很準的天平：左邊放反應前的質量，右邊放反應後全部碎片的質量。', set: { mode: 'fis' }, see: ['scale', 'en'], ctl: ['go'],
        do: { text: '再射一次中子，看天平往哪邊歪。', test: l => l.done(), tip: '按下按鈕，看天平。' }, got: '反應後變輕了一點點！消失的質量叫質量虧損，它變成能量了。', note: '核反應後總質量變小，這就是質量虧損。' },
      { sec: '質量就是能量', key: 'emc', t: '1 公克有多少能量？', say: '愛因斯坦說 $E=\\Delta mc^2$。c 是光速 $3\\times10^8$ m/s，平方以後非常大。', set: { mode: 'mass', dm: 0 }, see: ['E', 'mR', 'ER'], ctl: ['dm'],
        do: { text: '讓 1.0 公克的質量消失，看放出多少能量。', test: l => l.p.dm === 1, tip: '拉到最右邊。' }, got: '9 × 10¹³ J！大約等於燒掉三千公噸的煤。', note: '質能互換 $E=\\Delta mc^2$：一點點質量就能換到巨大的能量。' },
      { t: '自己算一次', say: '1 公克 = $10^{-3}$ 公斤。', keep: true, set: { dm: 1 }, see: ['E'], ctl: [],
        build: [
          { q: '$c^2$ 是多少？', opts: [['$9\\times10^{16}$'], ['$9\\times10^{8}$', '$(10^8)^2$ 是 $10^{16}$，次方要乘 2。']], ans: 0, add: '$c^2=(3\\times10^8)^2=9\\times10^{16}$' },
          { q: '乘上 $10^{-3}$ kg：', opts: [['$9\\times10^{13}$ J'], ['$9\\times10^{19}$ J', '16 + (−3) = 13。']], ans: 0, add: '$E=10^{-3}\\times9\\times10^{16}=9\\times10^{13}$ J' }], got: '記得質量要先換成公斤。' },
      { sec: '連鎖反應', key: 'chain', t: '一個引發一群', say: '每次分裂都會放出新的中子，又去撞別的鈾。', set: { mode: 'chain', rod: false }, see: ['cnt'], ctl: ['go'],
        do: { text: '射入一顆中子，看最後分裂了幾個。', test: l => l.cnt() >= 15, tip: '按一次按鈕，等它擴散。如果中途停了就再按一次。' }, got: '一下子就一大片！這叫連鎖反應。不加控制就是原子彈。' },
      { key: 'rod', t: '插入控制棒', say: '控制棒會吸收多出來的中子。記住剛才沒有控制棒時分裂了幾個，等一下比比看。', keep: true, set: { rod: false }, see: ['cnt', 'prev'], ctl: ['rod', 'go'],
        do: { text: '插入控制棒，再射一顆中子。', test: l => l.p.rod && l.cnt() >= 1 && l.quiet(), tip: '先打開控制棒，再按按鈕，等中子跑完。' }, got: '只分裂了幾個就穩住了，反應受到控制。核能電廠就是這樣，讓能量慢慢放出來燒水、推動渦輪發電。', note: '核電廠用控制棒吸收中子，讓連鎖反應穩定進行。' },
      { sec: '太陽的能量', key: 'fus', t: '把小的合起來', say: '剛好相反：把兩個很輕的原子核擠在一起。', set: { mode: 'fus' }, see: ['scale', 'en'], ctl: ['join'],
        do: { text: '按按鈕，看它們合成什麼。', test: l => l.done(), tip: '按下後等兩三秒。' }, got: '合成了氦，質量也變輕，同樣放出能量。這叫核融合，太陽就是這樣發光的。', note: '核融合：輕原子核合成較重的，太陽的能量來源。' },
      { key: 'cmp', t: '比較兩種反應', say: '左邊是分裂，右邊是融合，過程剛好相反。', set: { mode: 'both' }, see: [], ctl: [],
        ask: { q: '兩者的共同點是？', opts: [['都是把原子核打破', '融合是合起來。'], ['反應後總質量都變小，變成能量'], ['都是燃燒', '跟氧氣無關，不是燃燒。']], ans: 1 }, after: ['done'], got: '現在的核能電廠用的是核分裂；核融合發電還在研究中。' },
    ], ex: { stem: '某核反應爐每秒釋放', title: '每秒消失多少質量', result: '每秒只消失 1 公克的質量，就能放出這麼大的能量，因為 $c^2$ 非常大。', set: { mode: 'mass', dm: 1 }, see: ['E'], lines: [
      { q: '由 $E=\\Delta mc^2$，Δm 等於？', opts: [['$\\frac{E}{c^2}$'], ['$Ec^2$', '兩邊同除以 $c^2$。']], ans: 0, add: '$\\Delta m=\\frac{E}{c^2}$' },
      { q: '代入數字：', opts: [['$\\frac{9\\times10^{13}}{9\\times10^{16}}=10^{-3}$ kg'], ['$\\frac{9\\times10^{13}}{3\\times10^{8}}=3\\times10^{5}$ kg', '分母是 $c^2$，不是 c。']], ans: 0, add: '$\\Delta m=\\frac{9\\times10^{13}}{9\\times10^{16}}=10^{-3}$ kg = 1 公克' }] } },
  });
})();
;
/* js/teach/ch6.js */
/*
 * 第 6 章 量子現象：逐步教學。一個物件就是一步，一步只教一件事；欄位說明見 wave-lab/js/teach.js。
 * ex 是「帶你解題」：stem 對應題庫的應用題，lines 把解法拆成一行一問。
 */
(function () {
  const near = (a, b, e) => Math.abs(a - b) < (e || .001);
  Object.assign(WL.teach = WL.teach || {}, {
    // ───────── black ─────────
    black: { steps: [
      { sec: '發熱就會發光', t: '燒紅的鐵', say: '東西熱了就會發出電磁波。橫軸是波長，曲線越高表示那種波長的光越強。灰色虛線會留著 4000 K 的樣子。', set: { mode: 'star', T: 4000, ref: 4000 }, see: ['ref'], ctl: ['T'],
        do: { text: '把溫度從 4000 K 加到 6000 K，看顏色和曲線。', test: l => l.p.T === 6000, tip: '往右拉，每格 500 K。' }, got: '顏色從橘變到白，曲線也長高了很多。' },
      { key: 'peak', t: '最高點往哪裡跑？', say: '曲線的最高點，就是最強的波長。這一步把每條曲線都畫成一樣高，只看最高點在哪裡。', set: { mode: 'star', T: 3000, norm: true }, see: ['peak', 'TR', 'pR'], ctl: ['T'],
        rec: { id: 'b1', cols: ['溫度', '最強的波長'], rows: [3000, 5000, 6000].map(T => ({ name: `調到 ${T} K`, test: l => l.p.T === T, vals: l => [T + ' K', l.peak().toFixed(0) + ' nm'], def: [T + ' K', (3e6 / T).toFixed(0) + ' nm'] })) }, got: '溫度越高，最強的波長越短。' },
      { t: '找出規律', say: '比較表格裡的 3000 K 和 6000 K。', keep: true, set: { T: 6000, norm: true }, see: ['peak'], ctl: [], tab: 'b1',
        ask: { q: '溫度變 2 倍，最強的波長？', opts: [['變 2 倍', '1000 nm 變成 500 nm。'], ['變一半'], ['不變', '看表格的右邊。']], ans: 1 }, got: '成反比。所以看一顆星的顏色，就能知道它的溫度：藍白的星比紅的星熱。', note: '溫度越高，最強的波長越短（成反比）。' },
      { key: 'area', t: '整條曲線都變高', say: '曲線下面塗色的面積，代表放出的總能量。灰色虛線是 4000 K 時的樣子。', set: { mode: 'star', T: 4000, ref: 4000 }, see: ['area', 'ref', 'TR'], ctl: ['T'],
        do: { text: '把溫度調到 6000 K，和灰色虛線比一比。', test: l => l.p.T === 6000, tip: '拉到 6000 K。' }, got: '每一種波長的光都變強了，面積也大了很多。溫度越高，放出的總能量越大。', note: '溫度越高，放出的總能量越大。' },
      { sec: '古典物理的大麻煩', key: 'uv', t: '算出來是無限大？', say: '橘線是實驗量到的結果。一百多年前的物理（叫古典物理）也想算出這條線，長波長時算得很準。', set: { mode: 'star', T: 5000, old: false }, see: [], ctl: ['old'],
        do: { text: '打開「古典物理的預測」，看短波長那邊。', test: l => l.p.old, tip: '打開開關。' }, got: '越往紫外線，預測就衝到無限大，跟實驗完全不合，被叫做「紫外災難」。' },
      { key: 'hf', t: '普朗克的大膽假設', say: '1900 年，普朗克假設：能量不能想要多少就多少，只能一份一份地交換。每一份是 hf，h 是普朗克常數，f 是頻率。', set: { mode: 'step' }, see: ['hf'], ctl: [],
        ask: { q: 'h 固定不變。頻率越高，每一份 hf 就？', opts: [['越大'], ['越小', 'h 固定，f 變大，hf 會？']], ans: 0 }, got: '紫外線的頻率很高，一份的能量太大，很難湊到，所以紫外線那邊反而很弱。這樣算出來就和實驗完全吻合！', note: '普朗克：能量只能一份一份交換，每份 $E=hf$。' },
      { sec: '地球也是發熱體', key: 'ir', t: '地球發出什麼光？', say: '太陽約 6000 K，最強的是可見光。地球只有大約 300 K。', set: { mode: 'earth', gas: 40 }, see: [], ctl: [],
        ask: { q: '地球放出的電磁波，主要是？', opts: [['可見光', '溫度低很多，最強的波長會更長。'], ['紅外線']], ans: 1 }, after: ['lbl'], got: '溫度低 20 倍，波長就長 20 倍，落在紅外線。所以地球白天吸收可見光，一直放出紅外線。' },
      { key: 'gh', t: '溫室氣體', say: '二氧化碳和水氣幾乎不擋可見光，卻會吸收紅外線，再送回一部分。先看完全沒有溫室氣體的地球：平均 −18 °C。', keep: true, set: { gas: 0 }, see: ['lbl'], ctl: ['gas'],
        do: { text: '把溫室氣體加到「多」，看地表溫度。', test: l => l.p.gas >= 80, tip: '往右拉。' }, got: '有一些溫室氣體，地球才不會冷到零下十幾度；可是太多，溫度就會一直升高。', note: '溫室氣體讓可見光通過、吸收紅外線，使地表變暖。' },
    ], ex: { stem: '已知恆星 A（例如太陽）', title: '比較兩顆恆星', given: '恆星 A（例如太陽）的表面溫度約 $6000$ K，它的光譜在 $500$ nm 最強，是可見光。另一顆恆星 B 的表面溫度是 $3000$ K。恆星 B 的光譜，在哪個波長最強？那是可見光嗎？', result: '溫度變一半，最強的波長就變 2 倍，落在紅外線。所以比較冷的星，看起來偏紅。', set: { mode: 'star', T: 3000 }, see: [], after: ['peak', 'ref'], lines: [
      { q: '恆星 B 的溫度是 A 的一半，最強的波長會？', opts: [['變一半，250 nm', '溫度越低，最強的波長越長還是越短？'], ['變 2 倍，1000 nm']], ans: 1, add: '波長：500 × 2 = 1000 nm' },
      { q: '可見光大約是 400 到 700 nm。1000 nm 是？', opts: [['紫外線', '紫外線的波長比 400 nm 短。'], ['可見光', '1000 比 700 大，超出範圍了。'], ['紅外線']], ans: 2, add: '1000 nm 比紅光還長 → 紅外線' }] } },

    // ───────── photo ─────────
    photo: { steps: [
      { sec: '紅光的難題', t: '用紅光照金屬', say: '金屬板裡有很多電子（藍色小球）。先用紅光照照看。', set: { E: 1.8, I: 2, W: 'a' }, see: ['none'], ctl: ['I'],
        do: { text: '把光的強度開到最大（10），看有沒有電子跑出來。', test: l => l.p.I === 10 && l.hits() > 12, tip: '調到 10 之後，等一下讓光照過去。' }, got: '一個都沒有。紅光再亮也沒用。' },
      { t: '照久一點呢？', say: '紅光已經照了一陣子了。', keep: true, set: { E: 1.8, I: 10, W: 'a' }, see: ['none'], ctl: [], cmp: true,
        ask: { q: '如果繼續照一整天，會有電子跑出來嗎？', opts: [['會，能量會慢慢累積', '如果能累積，剛才照了那麼多，應該早就有了。'], ['不會']], ans: 1 }, got: '實驗結果就是不會。這讓一百多年前的科學家很困惑，因為他們以為光的能量可以累積。' },
      { t: '換顏色', say: '強度調回普通。這次改變光的顏色，也就是光的頻率。', set: { E: 1.8, I: 3, W: 'a' }, see: ['none'], ctl: ['E'],
        do: { text: '慢慢換顏色，直到開始有電子跑出來。', test: l => l.can() && l.out() >= 2, tip: '從紅光往右拉，經過橘光、黃光。' }, got: '換到某個顏色，電子突然就跑出來了！這個最低的頻率叫底限頻率。', note: '頻率要高過「底限頻率」，才會有電子跑出來。' },
      { t: '很暗的藍光', say: '用頻率夠高的藍光，但把強度開到最小。', set: { E: 2.6, I: 5, W: 'a' }, see: ['none'], ctl: ['I'],
        do: { text: '把強度調到最小（1），看還有沒有電子。', test: l => l.p.I === 1 && l.out() >= 1, tip: '調到 1 之後等一下。' }, got: '再暗也有電子！頻率夠高，光一照到就會跑出來。' },
      { sec: '光是一顆一顆的', key: 'why', t: '愛因斯坦的想法', say: '普朗克說，能量是一份一份給的。愛因斯坦再往前一步：光本身就是一顆一顆的「光子」，一顆光子只能把能量交給一個電子。', set: { E: 1.8, I: 6, W: 'a' }, see: ['ph', 'none'], ctl: [],
        ask: { q: '為什麼紅光再多顆都沒用？', opts: [['因為紅光的光子太少', '現在每秒有 6 顆，也沒有電子出來。'], ['因為每一顆的能量都不夠，又不能湊在一起'], ['因為紅光沒有能量', '紅光有能量，只是每一顆的能量比較小。']], ans: 1 }, got: '像投幣機只收一枚 10 元，丟再多枚 5 元都不會動。每一顆不夠就是不夠。', note: '一顆光子只交給一個電子，不能累加。' },
      { t: '每一顆的能量', say: '一顆光子的能量，就是普朗克說的那一份：$E=hf$。這麼小的能量用 eV（電子伏特）當單位。現在是紫光，每一顆 3.0 eV。', was: true, set: { E: 3, I: 4, W: 'a' }, see: ['ph', 'ER'], ctl: ['E'], wait: { text: '往右拉，換成紫外光，看一顆光子的能量變多少。', test: l => l.p.E >= 3.5 },
        ask: { q: '換成頻率更高的紫外光，每一顆光子的能量會？', opts: [['變大'], ['變小', '看 $E=hf$，h 固定，f 變大，E 呢？'], ['不變', '看 $E=hf$，h 固定，f 變大，E 呢？']], ans: 0 }, got: '頻率越高，每一顆越有力。同樣是光，紫外光的一顆比紅光的一顆能量大得多。', note: '光子能量 $E=hf$：頻率決定每一顆的能量。' },
      { sec: '能量去哪了', t: '電子拿到多少？', say: '用三種光照金屬甲。跑出來的電子有快有慢，我們記最快的那些，叫「最大動能」。', set: { E: 2.6, I: 4, W: 'a' }, see: ['ph', 'ER', 'kR'], ctl: ['E'],
        rec: { id: 'p1', cols: ['光子能量', '電子最大動能'], rows: [3, 4, 5].map(E => ({ name: `換顏色，讓光子能量變成 ${E.toFixed(1)} eV`, test: l => near(l.p.E, E, .01), vals: l => [E + ' eV', l.Ek().toFixed(0) + ' eV'], def: [E + ' eV', E - 2 + ' eV'] })) }, got: '電子拿到的比光子給的少。少了多少？' },
      { key: 'W', t: '少掉的能量', say: '電子被金屬抓住，要先用掉一些能量才能離開。用了多少？一排一排看，把光子能量減掉電子動能。', keep: true, set: { E: 5, I: 4, W: 'a' }, see: ['ph'], ctl: [], tab: 'p1',
        ask: { q: '每次都少多少？', opts: [['1 eV', '3 − 1、4 − 2、5 − 3，各是多少？'], ['2 eV'], ['每次不一樣', '3 − 1、4 − 2、5 − 3，各是多少？']], ans: 1 }, after: ['bill', 'Wt'], got: '固定少 2 eV。這 2 eV 被用來離開金屬，叫做「功函數」，記作 W。剩下的才變成動能。', note: '功函數 W：電子脫離金屬需要的最小能量。' },
      { key: 'eq', t: '寫成公式', say: '一顆光子給電子 5 eV。電子先用掉 2 eV 離開金屬（功函數 W），最多剩下 3 eV 變成動能（$E_k$）。', keep: true, set: { E: 5, I: 4, W: 'a' }, see: ['ph', 'bill', 'Wt'], ctl: [],
        build: [
          { q: '寫成式子，光子的能量 $hf$ 等於？', opts: [['離開金屬用掉的 $W$，加上剩下的動能 $E_k$'], ['只有動能 $E_k$', '有一部分先用來離開金屬了，就是灰色那一段。']], ans: 0, add: '$hf=W+E_k$' },
          { q: '那麼，剩下的動能 $E_k$ 是？', opts: [['$hf+W$', 'W 已經用掉了，要減掉還是加上？'], ['$hf-W$']], ans: 1, add: '$E_k=hf-W$' },
          { q: '如果 $hf$ 剛好等於 $W$，電子的動能是？', opts: [['0，剛好跑得出來'], ['$W$', '能量全部用來離開金屬，就沒有剩了。']], ans: 0, add: '底限頻率：$hf_0=W$' }],
        got: '這個式子讓愛因斯坦拿到諾貝爾獎。它說的就是能量守恆：給的 ＝ 用掉的 ＋ 剩下的。', note: '光電方程式：$hf=W+E_k$' },
      { sec: '亮度管什麼', t: '同一種光，開亮一點', say: '光子能量固定 4 eV，只改強度。光子什麼時候來是隨機的，所以要看「平均」每秒幾個。', set: { E: 4, I: 1, W: 'a' }, see: ['ph', 'nR', 'kR'], ctl: ['I'],
        rec: { id: 'p2', cols: ['強度', '平均每秒電子數', '最大動能'], rows: [2, 4, 8].map(I => ({ name: `把強度調到 ${I}`, test: l => l.p.I === I, vals: l => [I + '', I + ' 個', l.Ek().toFixed(0) + ' eV'], def: [I + '', I + ' 個', '2 eV'] })) }, got: '有一欄變了，有一欄沒變。' },
      { key: 'int', t: '兩件事分開管', say: '看表格：強度變大時，哪一欄跟著變？', keep: true, set: { E: 4, I: 8, W: 'a' }, see: ['ph'], ctl: [], tab: 'p2',
        ask: { q: '光變亮，改變的是？', opts: [['電子的動能', '看最右邊那一欄，都是 2 eV。'], ['電子的數量'], ['兩個都變', '看最右邊那一欄，都是 2 eV。']], ans: 1 }, got: '亮度代表光子的「數量」，光子多，跑出來的電子就多。每顆的能量由頻率決定，和亮度無關。', note: '頻率決定動能，強度決定數量。' },
      { key: 'metal', t: '換一種金屬', say: '金屬丙把電子抓得比較緊，要 4 eV 才能離開，也就是功函數 W 是 4 eV。現在的光子只有 3 eV。', set: { E: 3, I: 4, W: 'c' }, see: ['ph', 'none', 'bill', 'Wt'], ctl: ['E'],
        do: { text: '調整光子能量，讓金屬丙也跑出電子。', test: l => l.p.W === 'c' && l.can() && l.out() >= 1, tip: '要超過 4 eV。' }, got: '功函數越大，需要的頻率越高。每種金屬的底限頻率都不一樣。', note: '不同金屬的功函數不同，底限頻率也不同。' },
    ], ex: { stem: '以光子能量 $5$ eV 的紫外光', title: '算出最大動能', set: { E: 5, I: 4, W: 'a' }, see: ['ph'], after: ['ph', 'bill', 'Wt', 'kR'], lines: [
      { q: '先確認電子跑得出來嗎？光子有 5 eV，離開金屬要 2 eV：', opts: [['可以，5 比 2 大'], ['不行', '光子的能量比 2 eV 多，夠用。']], ans: 0, add: '5 eV > 2 eV，有電子跑出來' },
      { q: '離開金屬之後，剩下的動能最大是？', opts: [['5 + 2', '離開金屬用掉的能量，要減掉。'], ['5 − 2'], ['5 ÷ 2', '不是平分。先用掉 2，再看剩多少。']], ans: 1, add: '$E_k=hf-W=5-2=3\\,\\mathrm{eV}$' }] } },

    // ───────── matter ─────────
    matter: { steps: [
      { sec: '電子是粒子還是波', t: '只射一顆', say: '電子槍對著兩條細縫，後面是屏幕。', set: { v: 2, what: 'e' }, see: ['cnt'], ctl: ['one'],
        do: { text: '發射 1 顆電子，看它打在哪裡。', test: l => l.n() >= 1, tip: '按「發射 1 顆電子」。' }, got: '屏幕上只有一個小點。電子每次都是「一整顆」打到，這是粒子的特性。' },
      { t: '再多射一些', say: '一顆一顆射，每次的位置都不一樣。', keep: true, see: ['cnt'], ctl: ['one', 'ten'],
        do: { text: '發射 50 顆，看看有沒有規律。', test: l => l.n() >= 45, tip: '按「發射 50 顆」。' }, got: '看起來亂亂的，還看不出什麼。' },
      { key: 'stripe', t: '射很多很多', say: '繼續射，讓點累積。', keep: true, see: ['cnt'], ctl: ['many'],
        do: { text: '發射 1000 顆，等它們全部打到。', test: l => l.n() >= 950, tip: '按「發射 1000 顆」，等幾秒。' }, got: '出現一條一條的條紋！有的地方很多，有的地方幾乎沒有。' },
      { key: 'wave', t: '條紋代表什麼？', say: '你在光的雙狹縫看過一樣的圖案。', keep: true, see: ['cnt'], ctl: [],
        ask: { q: '只有什麼東西才會產生亮暗相間的干涉條紋？', opts: [['粒子', '粒子只會在兩條縫的後面各堆成一堆。'], ['波']], ans: 1 }, after: ['wave'], got: '電子也有波動性！而且就算一顆一顆射，條紋還是會出現，所以不是電子互撞造成的。', note: '電子雙狹縫出現干涉條紋，證明電子有波動性。' },
      { sec: '物質波', key: 'lam', t: '讓電子跑快一點', say: '德布羅意說：會動的東西都有波，叫物質波。先射慢的電子，再射快的，比較條紋的間距。', set: { v: 1, what: 'e' }, see: ['gap', 'vR', 'gR'], ctl: ['v', 'many'],
        rec: { id: 'm1', cols: ['電子的速率', '條紋間距'], rows: [1, 2, 4].map(v => ({ name: `速率 ${v} 倍，發射 1000 顆`, test: l => l.p.v === v && l.n() >= 600, vals: l => [v + ' 倍', ({ 1: '原本的寬度', 2: '一半', 4: '四分之一' })[v]], def: [v + ' 倍', ({ 1: '原本的寬度', 2: '一半', 4: '四分之一' })[v]] })) }, got: '速率越快，條紋越密。' },
      { t: '為什麼變密？', say: '回想光的雙狹縫：波長越長，條紋越寬；波長越短，條紋越密。', keep: true, set: { v: 4 }, see: ['gap'], ctl: [], tab: 'm1',
        ask: { q: '速率變快，條紋變密，代表波長？', opts: [['變長', '波長變長，條紋會變寬。'], ['變短']], ans: 1 }, got: '質量越大、速率越快，物質波的波長越短。', note: '質量越大、速率越快，物質波波長越短，條紋越密。' },
      { key: 'ball', t: '棒球也有波嗎？', say: '把電子換成棒球，也對著兩條縫丟。', set: { v: 2, what: 'ball' }, see: ['cnt'], ctl: ['ten'],
        do: { text: '丟 50 顆棒球，看看圖案。', test: l => l.n() >= 45, tip: '按「發射 50 顆」。' }, got: '只有兩堆，沒有條紋。棒球太重了，波長短到完全看不出來，不是沒有波。', note: '日常物體質量太大，物質波波長短到觀察不到。' },
      { key: 'dual', t: '到底是什麼？', say: '電子打到屏幕時是一個點，累積起來卻有條紋。光也一樣：干涉像波，光電效應像粒子。', set: { v: 2, what: 'e' }, see: ['cnt'], ctl: [],
        init: l => l.fill(1000), ask: { q: '所以光和電子？', opts: [['有時候是波，有時候變成粒子', '不是變來變去，而是本來就同時有兩種性質。'], ['同時有波動性和粒子性']], ans: 1 }, got: '這叫波粒二象性。波的強弱代表「在那裡出現的機會大不大」。', note: '波粒二象性：光和物質都同時具有波動性和粒子性。' },
    ], ex: { stem: '電子雙狹縫干涉實驗中，若「增大」電子槍', title: '加大電壓會怎樣', set: { v: 2, what: 'e' }, see: [], lines: [
      { q: '電壓變大，電子跑得？', opts: [['比較快'], ['比較慢', '電壓越大，推得越用力。']], ans: 0, add: '電壓 ↑ → 速率 ↑' },
      { q: '速率變快，物質波波長？', opts: [['變長', '越快、越重，波長越短。'], ['變短']], ans: 1, add: '速率 ↑ → 波長 ↓' },
      { q: '波長變短，條紋間距？', opts: [['變窄'], ['變寬', '波長越長，條紋才越寬。']], ans: 0, add: '波長 ↓ → 條紋間距變窄' }] } },

    // ───────── spectrum ─────────
    spectrum: { steps: [
      { sec: '原子的光譜', t: '彩虹和細線', say: '陽光通過三稜鏡，會出現連續的彩虹。可是發光的氫氣，只看得到幾條細細的線。比一比上下兩條。', set: { mode: 'cmp', el: 'H', up: 3, lo: 2 }, see: [], ctl: [],
        ask: { q: '只有幾條線，代表氫原子放出的光？', opts: [['只有特定幾種波長'], ['每一種波長都有', '那就會是連續的彩虹。']], ans: 0 }, got: '為什麼只有特定幾種？答案藏在電子的「樓層」裡。' },
      { key: 'step', t: '電子住的樓層', say: '波耳認為，電子只能待在特定的樓層，叫能階。不能停在兩層中間。右邊的數字是能量，負號代表電子被原子核抓住，越上層越接近 0。', set: { mode: 'emit', el: 'H', up: 3, lo: 2 }, see: ['ev'], ctl: ['go'],
        do: { text: '讓電子從第 3 層跳到第 2 層。', test: l => l.last() && l.last().a === 3, tip: '按「跳下去」。' }, got: '往下跳的時候，放出一顆紅色的光子，下面的光譜也多了一條紅線。', note: '電子只能在特定能階；往下跳會放出光子。' },
      { key: 'dE', t: '光子的能量', say: '剛才從第 3 層（−1.51 eV）跳到第 2 層（−3.4 eV）。', keep: true, see: ['ev', 'lam'], ctl: [],
        build: [
          { q: '兩層差多少？', opts: [['1.89 eV'], ['4.91 eV', '−1.51 − (−3.4)，是相減。']], ans: 0, add: '−1.51 − (−3.4) = 1.89 eV' },
          { q: '放出的光子能量是？', opts: [['剛好 1.89 eV'], ['隨便多少都可以', '能量守恆：少掉的能量全部給了光子。']], ans: 0, add: '光子能量 = 能階差 = 1.89 eV' }], after: ['dR'], got: '樓層固定，差值就固定，所以只會放出特定的光。', note: '光子能量 ＝ 兩個能階的差：$\\Delta E=hf$。' },
      { t: '從更高的地方跳', say: '比較不同的跳法。', set: { mode: 'emit', el: 'H', up: 3, lo: 2 }, see: ['ev', 'dR', 'lR', 'kR', 'lam'], ctl: ['up', 'go'],
        rec: { id: 'sp1', cols: ['跳法', '能階差', '波長'], rows: [[3, '1.89 eV', '656 nm'], [4, '2.55 eV', '486 nm']].map(([u, e, w]) => ({ name: `從第 ${u} 層跳到第 2 層`, test: l => l.last() && l.last().a === u && l.p.up === u, vals: l => [u + ' → 2', l.last().E.toFixed(2) + ' eV', l.last().l.toFixed(0) + ' nm'], def: [u + ' → 2', e, w] })) }, got: '跳得越遠，光的顏色越偏藍。' },
      { key: 'lam', t: '找出規律', say: '看表格的後面兩欄：能階差和波長。', keep: true, set: { up: 4 }, see: ['ev', 'lam'], ctl: [], tab: 'sp1',
        ask: { q: '能階差越大，放出的光波長？', opts: [['越長', '2.55 eV 的那條是 486，比 656 短。'], ['越短']], ans: 1 }, got: '能量大 → 頻率高 → 波長短。有一個好用的算法：波長（nm）= 1240 ÷ 能階差（eV）。用 1240 ÷ 1.89 檢查，就是 656。', note: '能階差越大，光的頻率越高、波長越短。波長（nm）= 1240 ÷ 能階差（eV）。' },
      { sec: '吸收光', key: 'abs', t: '用光把電子送上去', say: '電子在第 2 層。反過來，用光能把它送到上面嗎？第 3 層比第 2 層高 1.89 eV，這顆光子只有 1.50 eV。', set: { mode: 'absorb', el: 'H', E: 1.5 }, see: ['ev'], ctl: ['shoot'], wait: { text: '先按「射入光子」，看電子有沒有動。', test: l => l.ab() && l.ab().t > 1.2 },
        ask: { q: '電子有跳上去嗎？', opts: [['有，跳了一點點', '電子不能停在樓層中間，再按一次看清楚。'], ['沒有，光直接穿過去']], ans: 1 }, got: '能量不對，它完全不理。' },
      { t: '找到對的能量', say: '從第 2 層到第 3 層，差 1.89 eV。', keep: true, set: { E: 1.5 }, see: ['ev'], ctl: ['E', 'shoot'],
        do: { text: '調整光子能量，讓電子跳上去。', test: l => l.ab() && l.ab().hit > 0 && l.ab().t > .8, tip: '調到 1.89 eV，再射入。' }, got: '一定要「剛好等於」能階差才會吸收，多一點、少一點都不行。', note: '吸收光子時，能量必須剛好等於能階差。' },
      { sec: '原子的指紋', key: 'finger', t: '換成鈉', say: '前面都是氫。鈉的樓層高度和氫不一樣，看右邊的數字。', set: { mode: 'emit', el: 'Na', up: 2, lo: 1 }, see: ['ev', 'lam', 'lR', 'kR'], ctl: ['go'],
        do: { text: '讓鈉的電子從第 2 層跳到第 1 層。', test: l => !!l.last(), tip: '按「跳下去」。' }, got: '是黃光！老式的黃色路燈就是鈉燈。每種元素的譜線都不同，像指紋一樣，所以看星光就知道星星上有什麼元素。', note: '每種元素的譜線不同，可以用來辨認元素。' },
    ], ex: { stem: '某原子由能量 $-1.5$ eV', title: '算出光的波長', result: '500 nm 在 400 到 700 nm 之間，是可見光（綠光）。', set: { mode: 'emit', el: 'H', up: 3, lo: 2 }, see: ['ev'], lines: [
      { q: '光子的能量是？', opts: [['−1.5 − (−3.98) = 2.48 eV'], ['1.5 + 3.98 = 5.48 eV', '是兩個能階的「差」。']], ans: 0, add: 'ΔE = 2.48 eV' },
      { q: '波長 = 1240 ÷ 能量：', opts: [['1240 ÷ 2.48 = 500 nm'], ['1240 × 2.48', '用除的。']], ans: 0, add: 'λ = 1240 ÷ 2.48 = 500 nm' },
      { q: '500 nm 是？', opts: [['紫外線', '紫外線比 400 nm 短。'], ['可見光'], ['紅外線', '紅外線比 700 nm 長。']], ans: 1, add: '可見光（綠色）' }] } },
  });
})();
;
/* ../wave-lab/js/figs.js */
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
/* js/figs/ch1-3.js */
/*
 * 例題與題庫題的情境圖：第 1 章 測量與單位、第 2 章 物質的組成與交互作用、第 3 章 物體的運動。
 * 工具在 wave-lab/js/figs.js。ans() 是答完才出現的部分，圖上不能先洩漏答案。
 */
(function () {
  const H = WL.figKit, { K, T, L, P, C, R, A, B, ball, dim, pill, q, ans, pre, at, g, rot, N, sin, arc, spring, nucleus, box, therm, flame, star, svg, sky } = H, F = WL.figs;
  const card = (x, y, w, h, s) => R(x, y, w, h, '#fff', K.line, 16) + s;
  const elec = (x, y, r) => C(x, y, r || 8, K.blue, '#fff', 2.5);
  const car = (x, y, col, bird) => (bird ? B(bird, x, y - 18, 58) : '') + R(x - 38, y - 30, 76, 20, col || K.brand, null, 9) + C(x - 21, y - 8, 9, K.ink) + C(x + 21, y - 8, 9, K.ink) + C(x - 21, y - 8, 3, '#fff') + C(x + 21, y - 8, 3, '#fff');
  const grid = (x, y, n, on, cols, s) => N(n, i => C(x + (i % cols) * s, y + Math.floor(i / cols) * s, s * .36, i < on ? K.or : '#D3DAEC'));

  // ---------- 第 1 章 ----------
  F['scale.ex'] = () => svg(ball(150, 130, 46, 'M', '#7C93EE', K.navy) + ball(450, 130, 34, 'm', K.or) + A(200, 130, 262, 130) + A(412, 130, 350, 130) + T(231, 104, 'F', { c: K.red, s: 26 }) + T(381, 104, 'F', { c: K.red, s: 26 }) + dim(150, 206, 450, 206, 'r', K.blue, { d: 28, s: 26 })
    + card(40, 262, 520, 128, T(300, 300, 'F：kg·m/s²　M、m：kg　r：m', { s: 24 }) + pre(T(300, 356, 'G 的單位 = ？', { s: 28, c: K.brand })) + ans(T(300, 356, 'G：m³·kg⁻¹·s⁻²', { s: 28, c: K.brand }))));
  F['scale.0'] = () => svg(C(250, 200, 140, '#E2E8FF', '#9AA5C6', 3) + C(250, 200, 88, '#CFDAFF') + elec(160, 130) + elec(330, 112) + elec(306, 306) + C(250, 200, 9, K.or, '#fff', 3) + L(110, 200, 110, 376, K.blue, 2, '4 6') + L(390, 200, 390, 376, K.blue, 2, '4 6') + dim(110, 370, 390, 370, '', K.blue) + pre(T(250, 410, '直徑 ？ m', { c: K.blue, s: 27 })) + ans(T(250, 410, '10⁻¹⁰ m', { c: K.blue, s: 27 })) + T(480, 120, '一個原子') + B('think', 490, 330, 130));
  F['scale.1'] = () => { const D = [['溫度', 'K'], ['電荷', 'C'], ['能量', 'J'], ['電壓', 'V'], ['力', 'N']], X = i => 64 + i * 118;
    return svg(T(300, 74, '哪一個是「基本單位」？', { s: 27 }) + ans(R(X(0) - 56, 116, 112, 172, '#FFE9B8', K.yel, 20, 5)) + D.map((d, i) => card(X(i) - 50, 122, 100, 160, T(X(i), 158, d[0], { c: K.mut, halo: false }) + `<text x="${X(i)}" y="246" text-anchor="middle" font-size="62" font-weight="800" fill="${K.brand}">${d[1]}</text>`)).join('') + ans(T(300, 340, '其他四個都是由基本單位組合出來的', { c: K.red })) + pre(B('think', 300, 404, 104))); };
  F['scale.2'] = () => svg(R(40, 96, 400, 230, '#F7B18C', '#C46A3C', 115) + R(84, 140, 312, 142, '#A9DDB5', '#6FB083', 71) + C(240, 211, 5, K.ink) + dim(40, 362, 440, 362, '原子放大成 100 m', K.blue, { d: 34 }) + pre(q(300, 168) + L(284, 184, 246, 207, K.ink, 2.5)) + ans(L(290, 180, 246, 207, K.ink, 2.5) + T(300, 172, '約 1 mm 的彈珠', { c: K.red })) + T(516, 150, '原子核') + T(516, 180, '有多大？') + B('wow', 516, 320, 118));
  F['scale.3'] = () => { const X = [110, 300, 490]; return svg(T(300, 70, '現在的單位，是靠什麼定義的？', { s: 26 }) + X.map(x => card(x - 82, 104, 164, 216, '')).join('')
    + C(110, 178, 44, '#EFF3FF', K.brand, 5) + L(110, 178, 110, 150, K.ink, 5) + L(110, 178, 130, 188, K.ink, 5) + T(110, 258, '秒')
    + R(270, 158, 60, 64, '#9AA6C6', '#5B6685', 10) + R(286, 142, 28, 18, '#7E88A8', null, 5) + T(300, 200, '1 kg', { halo: false, c: '#fff', s: 21 }) + T(300, 258, '公斤')
    + therm(490, 132, 74, .6) + T(490, 258, '克耳文') + pre(X.map(x => T(x, 298, '？', { s: 30, c: K.red })).join('')) + ans(T(300, 298, '普朗克常數 h', { c: K.red, s: 22 })) + pre(B('think', 300, 414, 88)) + ans(T(300, 372, '公斤不再靠巴黎的那塊金屬了', { c: K.red }))); };

  // ---------- 第 2 章 ----------
  const tube = (y, lbl) => R(30, y - 78, 540, 156, '#fff', '#9AA5C6', 40) + R(52, y - 20, 26, 40, '#9AA6C6', '#5B6685', 5) + L(250, y - 52, 420, y - 52, '#E5412F', 9) + L(250, y + 52, 420, y + 52, K.navy, 9) + P(`M80 ${y}H250C320 ${y} 370 ${y - 14} 410 ${y - 32}L536 ${y - 62}`, '#21A366', 6) + (lbl ? T(238, y - 42, '＋', { c: '#E5412F', s: 30, a: 'end' }) + T(238, y + 63, '−', { c: K.navy, s: 34, a: 'end' }) : '');
  F['atom.ex'] = () => svg(tube(130, true) + T(66, 172, '陰極', { s: 22 }) + T(140, 114, '射線', { c: '#157A50' }) + ['鋁', '銅', '鐵'].map((m, i) => card(60 + i * 160, 246, 140, 66, T(130 + i * 160, 288, '換成' + m, { halo: false }))).join('') + T(300, 350, '量到的荷質比都一樣', { s: 25 }) + at(1, T(330, 162, '帶負電', { c: K.red })) + ans(T(300, 396, '這種粒子，每一種原子裡都有', { c: K.red, s: 25 })));
  F['atom.0'] = () => { const lk = (a, b, c, d) => L(a, b, c, d, '#9AA5C6', 3); return svg(lk(190, 84, 120, 150) + lk(220, 84, 330, 134) + lk(310, 196, 250, 262) + lk(350, 196, 420, 262) + C(205, 60, 40, '#DCE4FF', '#9AA5C6') + C(205, 60, 6, K.or) + elec(176, 46, 6) + elec(232, 74, 6) + T(268, 68, '原子', { a: 'start' }) + elec(112, 166, 13) + T(112, 210, '電子') + nucleus(330, 166, 26, 9, 11) + T(376, 174, '原子核', { a: 'start' }) + C(240, 290, 28, K.or, '#fff', 3) + C(430, 290, 28, '#9AA6C6', '#fff', 3) + T(240, 346, '質子') + T(430, 346, '中子')
    + pre(q(240, 290) + q(430, 290) + T(335, 398, '裡面還有東西嗎？', { s: 25, c: K.brand })) + ans([[240, 290], [430, 290]].map(p => [[-11, 7], [11, 7], [0, -12]].map(d => C(p[0] + d[0], p[1] + d[1], 8, K.yel, K.ink, 2)).join('')).join('') + T(335, 398, '質子、中子由夸克組成', { s: 25, c: K.red }) + T(112, 238, '（輕子）', { c: K.red }))); };
  const foil = (o) => { const ys = [96, 138, 180, 222, 264, 306]; return R(20, 172, 66, 60, '#7E88A8', '#5B6685', 8) + `<rect x="300" y="62" width="16" height="286" rx="4" fill="#FFC83D" stroke="#B98300" stroke-width="3"/>` + ys.map((y, i) => i === 3 ? P(`M88 ${y}H300L196 332`, K.or, 4) : i === 1 ? P(`M88 ${y}H306L520 74`, K.or, 4) : P(`M88 ${y}H520`, K.or, 4)).join('') + (o || ''); };
  F['atom.1'] = () => svg(g(0, 10, 1, foil()) + T(54, 162, 'α 粒子') + T(308, 392, '金箔') + T(440, 368, '大多數直直穿過', { s: 22 }) + T(190, 372, '極少數大角度偏折', { s: 22 }) + ans(card(388, 96, 190, 176, C(483, 170, 58, '#E2E8FF', '#9AA5C6', 2.5) + C(483, 170, 8, K.or) + T(483, 256, '中間很小、帶正電', { s: 21, c: K.red }))));
  F['atom.2'] = () => svg(g(14, 6, .95, tube(110, true)) + T(300, 224, '陰極射線', { s: 24 }) + g(80, 236, .46, foil()) + T(470, 320, '金箔散射', { s: 24 }) + ans(T(330, 146, '帶負電', { c: K.red }) + T(470, 356, '原子大多是空的', { c: K.red, s: 22 }) + T(470, 388, '中間有原子核', { c: K.red, s: 22 })));

  const pics = { strong: (x, y) => nucleus(x, y, 34, 12, 11), em: (x, y) => ball(x - 34, y, 20, '+') + ball(x + 34, y, 20, '−', K.blue, K.navy), weak: (x, y) => ball(x - 34, y, 21, 'n', '#9AA6C6', K.mut) + A(x - 6, y, x + 22, y, K.mut, 5) + ball(x + 48, y - 12, 15, 'p') + elec(x + 46, y + 20, 8), grav: (x, y) => star(x, y, 18, K.yel) + `<ellipse cx="${x}" cy="${y}" rx="58" ry="24" fill="none" stroke="#9AA5C6" stroke-width="3"/>` + C(x + 52, y + 10, 9, K.blue), rub: (x, y) => L(x - 60, y + 26, x + 60, y + 26, '#A08B6C', 5) + box(x - 28, y - 22, 52, 46, '') + A(x + 26, y, x + 64, y) };
  const four = (D, title) => svg(T(270, 48, title, { s: 25 }) + D.map((d, i) => { const x = 160 + (i % 2) * 280, y = 72 + Math.floor(i / 2) * 170; return card(x - 130, y, 260, 156, pics[d[0]](x, y + 56) + T(x, y + 138, d[1], { halo: false }) + (d[2] || '')); }).join(''));
  const tagAt = (i, t) => T(160 + (i % 2) * 280, 72 + Math.floor(i / 2) * 170 + 138, t, { c: K.red, halo: false });
  F['forces.ex'] = () => four([['strong', ''], ['rub', ''], ['grav', ''], ['weak', '']], '各是哪一種力在作用？').replace('</svg>', ['原子核的結合', '摩擦', '行星公轉', 'β 衰變'].map((t, i) => { const n = [1, 2, 2, 3][i], r = ['強力', '電磁力', '重力', '弱力'][i], x = 160 + (i % 2) * 280, y = 210 + Math.floor(i / 2) * 170; return T(x - (i === 0 ? 38 : 34), y, t, { halo: false }) + at(n, T(x + (i === 0 ? 76 : i === 1 ? 50 : 62), y, r, { c: K.red, halo: false })); }).join('') + '</svg>');
  F['forces.0'] = () => four([['strong', '強力', ans(T(236, 104, '最強', { c: K.red }))], ['em', '電磁力'], ['weak', '弱力'], ['grav', '重力', ans(T(516, 274, '最弱', { c: K.red }))]], '誰最強？誰最弱？');
  F['forces.1'] = () => svg(L(30, 330, 400, 330, '#A08B6C', 8) + box(150, 232, 120, 96, '木箱', 25) + P('M270 280H400', '#8A6A3A', 7) + T(336, 266, '繩張力') + A(210, 232, 210, 150, K.brand) + T(210, 136, '正向力') + A(150, 326, 74, 326, K.navy) + T(86, 306, '摩擦力') + pre(B('think', 480, 330, 140) + T(480, 170, '它們其實是…？', { s: 24 })) + ans(card(396, 84, 188, 250, N(6, i => C(436 + (i % 3) * 54, 150 + Math.floor(i / 3) * 70, 24, '#CFDAFF', K.blue, 2.5) + C(436 + (i % 3) * 54, 150 + Math.floor(i / 3) * 70, 5, K.or)) + T(490, 114, '放大看原子', { s: 22, halo: false }) + T(490, 288, '電子互相排斥', { s: 22, c: K.red, halo: false }) + T(490, 318, '＝電磁力', { s: 22, c: K.red, halo: false }))));
  F['forces.2'] = () => four([['strong', '強力', ans(tagAt(0, '　　　　　　　很短').replace('　　　　　　　', '強力：10⁻¹⁵ m，'))], ['em', '電磁力'], ['weak', '弱力'], ['grav', '重力']].map((d, i) => [d[0], pre(''), pre(T(160 + (i % 2) * 280, 210 + Math.floor(i / 2) * 170, d[1], { halo: false })) + ans(T(160 + (i % 2) * 280, 210 + Math.floor(i / 2) * 170, ['強力：約 10⁻¹⁵ m', '電磁力：無限遠', '弱力：管衰變', '重力：無限遠'][i], { c: K.red, halo: false }))]), '它們各能管多遠？');

  F['coulomb.ex'] = () => svg(T(64, 72, '原來', { c: K.mut }) + ball(150, 110, 26, '+') + ball(290, 110, 26, '+') + A(120, 110, 40, 110) + A(320, 110, 400, 110) + T(380, 92, 'F', { c: K.red, s: 26 }) + dim(150, 164, 290, 164, '', K.blue) + T(220, 200, '距離 r', { c: K.blue }) + T(64, 262, '變遠', { c: K.mut }) + ball(100, 300, 26, '+') + ball(520, 300, 26, '+') + dim(100, 354, 520, 354, '', K.blue) + T(310, 392, '距離 3r', { c: K.blue }) + pre(T(520, 256, '力 = ？', { c: K.red, s: 26 })) + ans(A(70, 300, 58, 300, K.red, 5) + A(550, 300, 562, 300, K.red, 5) + T(500, 256, '力 = F/9', { c: K.red, s: 26 })) + at(2, T(310, 292, 'r² 變成 9 倍', { c: K.brand })));
  F['coulomb.0'] = () => svg(ball(160, 170, 44, 'q₁') + ball(440, 170, 34, 'q₂', K.blue, K.navy) + dim(160, 244, 440, 244, '', K.mut) + T(300, 282, '距離 r', { c: K.mut }) + pre(T(300, 178, '力和什麼有關？', { s: 25 }) + B('think', 300, 404, 108)) + ans(A(212, 170, 274, 170) + A(398, 170, 336, 170) + T(300, 350, '電量乘積越大，力越大', { c: K.red, s: 25 }) + T(300, 388, '距離變 2 倍，力變 1/4', { c: K.red, s: 25 })));
  F['coulomb.1'] = () => svg(ball(170, 200, 58, '+4Q') + ball(430, 200, 36, '+Q') + T(170, 296, '甲') + T(430, 296, '乙') + pre(T(56, 160, 'F₂ = ？', { c: K.navy, s: 25 }) + T(530, 160, 'F₁ = ？', { c: K.red, s: 25 }) + B('think', 300, 400, 100)) + ans(A(108, 200, 22, 200, K.navy, 9) + T(66, 176, 'F₂', { c: K.navy, s: 26 }) + A(470, 200, 556, 200, K.red, 9) + T(512, 176, 'F₁', { c: K.red, s: 26 }) + T(300, 370, '一樣大，方向相反', { c: K.red, s: 27 })) + T(300, 70, '甲給乙的力是 F₁，乙給甲的力是 F₂', { s: 23 }));
  F['coulomb.2'] = () => svg(card(20, 84, 270, 210, ball(92, 170, 28, '+') + ball(218, 170, 28, '−', K.blue, K.navy) + T(155, 268, '靜電力', { halo: false, s: 25 })) + card(310, 84, 270, 210, ball(386, 170, 42, '', '#5AA0E8', K.navy) + ball(518, 170, 18, '', '#C6CEE0', K.mut) + T(445, 268, '萬有引力', { halo: false, s: 25 })) + T(270, 56, '哪裡一樣？哪裡不一樣？', { s: 25 }) + pre(B('think', 300, 412, 110)) + ans(T(155, 334, '可以吸引、可以排斥', { c: K.red, s: 24 }) + T(445, 334, '只會吸引', { c: K.red, s: 24 }) + T(300, 384, '都和距離平方成反比', { c: K.brand, s: 25 })));

  const clock = (x, y, r) => C(x, y, r, '#fff', K.brand, 5) + L(x, y, x, y - r * .6, K.ink, 5) + L(x, y, x + r * .42, y + r * .2, K.ink, 5);
  const tree = (x, y) => R(x - 12, y - 70, 24, 70, '#A9754A', '#6E4726', 5) + C(x - 34, y - 88, 32, '#6CC08B') + C(x + 34, y - 88, 32, '#6CC08B') + C(x, y - 122, 40, '#7BD19B');
  F['decay.ex'] = () => svg(tree(110, 178) + T(110, 214, '活著時') + T(490, 214, '現在的古木') + R(430, 122, 120, 44, '#B98A5E', '#6E4726', 20) + C(538, 144, 21, '#E2BD93', '#6E4726') + C(538, 144, 9, 'none', '#6E4726', 2.5) + grid(56, 248, 16, 16, 4, 34) + grid(438, 248, 16, 4, 4, 34) + T(110, 398, '碳-14 全部', { s: 22 }) + T(490, 398, '剩下 1/4', { s: 22 }) + A(196, 300, 404, 300, K.brand) + pre(T(300, 282, '過了 ？ 年', { c: K.brand, s: 25 })) + T(300, 338, '半衰期 5700 年', { s: 21, c: K.mut }) + at(1, T(300, 236, '經過 2 個半衰期', { c: K.red })) + ans(T(300, 282, '11400 年', { c: K.brand, s: 27 })));
  F['decay.0'] = () => svg(R(20, 160, 110, 100, '#5B6685', '#3B4460', 12) + T(75, 218, '射源', { c: '#fff', halo: false }) + ['α', 'β', 'γ'].map((s, i) => { const y = 90 + i * 120; return L(130, 210, 210, y, '#C6CEE6', 4, '3 9') + A(210, y, 336, y, [K.red, K.blue, '#7A3FE0'][i], 6) + T(270, y - 20, s, { s: 34, c: [K.red, K.blue, '#7A3FE0'][i] }); }).join('') + pre(q(386, 90, 28) + q(386, 210, 28) + q(386, 330, 28) + B('think', 510, 300, 130)) + ans(nucleus(380, 90, 20, 4, 13) + T(424, 98, '氦核', { a: 'start', s: 27, c: K.red }) + elec(380, 210, 13) + T(424, 218, '電子', { a: 'start', s: 27, c: K.blue }) + sin(350, 410, 330, 14, 20, '#7A3FE0', 4) + T(424, 338, '電磁波', { a: 'start', s: 27, c: '#7A3FE0' })));
  F['decay.1'] = () => svg(card(30, 90, 210, 210, grid(66, 126, 16, 16, 4, 46)) + card(360, 90, 210, 210, ans(grid(396, 126, 16, 8, 4, 46)) + pre(q(465, 195, 40))) + T(135, 340, '一開始') + T(465, 340, '過了一個半衰期') + clock(300, 150, 34) + A(256, 214, 344, 214, K.brand) + ans(T(300, 392, '剩下一半，不管熱不熱、多不多', { c: K.red, s: 24 })) + pre(T(300, 392, '還會剩下多少？', { s: 25 })));
  F['decay.2'] = () => svg(['α', 'β', 'γ'].map((s, i) => { const y = 80 + i * 126, col = [K.red, K.blue, '#7A3FE0'][i]; return T(48, y + 12, s, { s: 36, c: col }) + nucleus(140, y, 32, 12, 11) + A(196, y, 262, y, K.mut, 5) + nucleus(322, y, i === 0 ? 27 : 32, i === 0 ? 9 : 12, 11) + (i === 0 ? nucleus(396, y - 10, 13, 4, 9) : i === 1 ? elec(396, y - 10, 10) : sin(372, 424, y - 10, 9, 16, col, 4)) + pre(T(512, y + 8, '數字怎麼變？', { s: 21, c: K.mut })) + ans([['質量數 −4', '原子序 −2'], ['質量數不變', '原子序 +1'], ['質量數不變', '原子序不變']][i].map((t, k) => T(512, y - 6 + k * 30, t, { s: 22, c: K.red })).join('')); }).join('') + L(20, 143, 580, 143, K.line, 2) + L(20, 269, 580, 269, K.line, 2));

  // ---------- 第 3 章 ----------
  F['graph.ex'] = () => { const gx = 90, gy = 380, X = t => gx + t * 78, Y = v => gy - v * 7; return svg(R(0, 128, 600, 8, '#C9D2EE', null, 4) + car(92, 128, K.brand, 'oops') + A(134, 106, 214, 106) + T(222, 92, '20 m/s', { c: K.red, a: 'start' }) + car(474, 128, '#A9A1F2') + T(474, 86, '停下來', { s: 22 }) + dim(92, 158, 474, 158, '', K.blue) + pre(T(283, 188, '滑行距離 ？', { c: K.blue })) + ans(T(283, 188, '50 m', { c: K.blue, s: 26 }))
      + at(2, P(`M${X(0)} ${Y(0)}V${Y(20)}L${X(5)} ${Y(0)}Z`, null, 0, 'rgba(255,200,61,.5)')) + P(`M${gx} 214V${gy}H540`, K.mut, 3) + at(2, P(`M${X(0)} ${Y(20)}L${X(5)} ${Y(0)}`, K.brand, 6)) + C(X(0), Y(20), 8, K.brand) + C(X(5), Y(0), 8, K.brand) + T(gx - 10, Y(20) + 8, '20', { a: 'end' }) + T(gx - 10, gy + 8, '0', { a: 'end' }) + T(gx + 14, 224, 'v (m/s)', { a: 'start', s: 21, c: K.red }) + T(566, gy + 8, 't', { c: K.blue }) + T(330, 268, '每秒少 4 m/s', { c: K.brand, a: 'start' }) + pre(T(X(5), gy + 30, '？ 秒', { c: K.blue })).replace('class="pre"', 'class="pre p1"') + at(1, R(X(5) - 44, gy + 8, 88, 30, '#F6F8FF', null, 0) + T(X(5), gy + 30, '5 秒', { c: K.blue }))); };
  F['graph.0'] = () => svg(P('M100 60V340H560', K.mut, 4) + T(118, 62, '速度 v', { a: 'start', c: K.red, s: 25 }) + T(556, 378, '時間 t', { a: 'end', c: K.blue, s: 25 }) + P('M100 290L520 100', K.brand, 7) + P('M210 240H400', K.blue, 4, null, '8 8') + P('M400 240V156', K.red, 4, null, '8 8') + pre(T(430, 250, '斜率 = ？', { a: 'start', s: 26 })) + ans(T(305, 270, '時間變化', { c: K.blue }) + T(414, 206, '速度變化', { a: 'start', c: K.red }) + T(330, 400, '斜率 = 加速度', { c: K.red, s: 27 })));
  F['graph.1'] = () => svg(L(40, 384, 560, 384, '#8993B0', 5) + B('happy', 130, 384, 116) + [[330, .14], [262, .22], [206, .32], [162, .45], [130, .62]].map(p => C(250, p[0], 15, K.or).replace('/>', ` opacity="${p[1]}"/>`)).join('') + L(180, 92, 470, 92, '#9AA5C6', 3, '6 8') + C(250, 92, 21, K.or, '#A84A1C', 4) + T(292, 74, '最高點的瞬間', { a: 'start', s: 25 }) + A(206, 330, 206, 210, K.mut, 5) + T(196, 196, '往上丟', { s: 21, c: K.mut, a: 'end' }) + pre(T(430, 190, '速度 = ？', { s: 28, c: K.red }) + T(430, 240, '加速度 = ？', { s: 28, c: K.brand })) + ans(T(430, 170, '速度 = 0', { s: 28, c: K.red }) + A(250, 118, 250, 206, K.brand, 9) + T(430, 222, '加速度 g，向下', { s: 28, c: K.brand })));

  const ice = y => R(-200, y, 1000, 40, '#CFE4FF', null, 0) + L(-200, y, 800, y, '#8DB6EE', 4);
  F['force.ex'] = () => svg(ice(280) + T(300, 312, '光滑水平面', { halo: false, c: '#2B5F9E', s: 21 }) + box(236, 190, 128, 90, '2 kg', 30) + A(364, 235, 554, 235, K.red, 10) + T(470, 212, '10 N', { c: K.red, s: 27 }) + A(236, 235, 160, 235, K.navy, 10) + T(190, 212, '4 N', { c: K.navy, s: 27 }) + at(1, pill(300, 82, '合力 6 N，向右', K.yel, K.ink, 26)) + pre(T(300, 380, '加速度 = ？', { s: 28, c: K.brand })) + ans(A(240, 146, 360, 146, K.brand, 9) + T(300, 380, 'a = 3 m/s²，向右', { s: 28, c: K.brand })));
  F['force.0'] = () => svg(ice(300) + T(300, 332, '光滑的冰面，沒有推也沒有拉', { halo: false, c: '#2B5F9E', s: 22 }) + R(70, 276, 90, 24, K.brand, K.navy, 10) + B('happy', 115, 280, 80) + A(166, 288, 246, 288, K.red) + T(166, 250, '原本就在滑', { s: 22, c: K.red, a: 'start' }) + pre(q(420, 250, 34) + T(420, 190, '接下來會怎樣？', { s: 25 })) + ans([1, 2, 3].map(i => R(145 + i * 118, 276, 90, 24, '#A9A1F2', null, 10)).join('') + T(330, 178, '每秒走一樣遠，一直滑下去', { c: K.red, s: 24 })) + T(270, 70, '不受力的物體', { s: 27 }));
  F['force.1'] = () => svg(L(-100, 352, 700, 352, '#8993B0', 5) + R(56, 100, 440, 214, '#FFE2A8', '#B98300', 26, 5) + R(84, 126, 384, 128, '#EAF3FF', '#9AB4DA', 12) + C(150, 322, 30, K.ink) + C(150, 322, 11, '#fff') + C(404, 322, 30, K.ink) + C(404, 322, 11, '#fff') + rot(17, 270, 306, B('oops', 270, 306, 150)) + L(56, 280, 496, 280, '#B98300', 3) + P('M500 338q30 -4 40 -20M506 350q44 -4 58 -28', '#9AA5C6', 4) + T(276, 60, '公車往右開，突然煞車', { s: 26 }) + pre(T(276, 402, '乘客為什麼往前倒？', { s: 25 })) + ans(A(352, 206, 452, 206, K.red, 8) + T(182, 164, '保持原速', { c: K.red, s: 24, halo: false }) + T(276, 402, '公車變慢了，乘客還沒有', { c: K.red, s: 25 })));
  F['force.2'] = () => { const pn = (x, t, v, T1) => T(x, 64, t, { s: 26 }) + L(x - 90, 86, x + 90, 86, '#5B6685', 10) + L(x, 90, x, 200, '#8A6A3A', 5) + box(x - 46, 200, 92, 74, '貨物', 23) + A(x, 276, x, 346, K.navy, 8) + T(x + 16, 340, 'mg', { a: 'start', c: K.navy, s: 26 }) + A(x + 92, 262, x + 92, v, K.mut, 6) + pre(T(x - 16, 156, '張力 ？', { a: 'end', c: K.red })) + ans(A(x, 200, x, 200 - T1, K.red, 9) + T(x - 24, 156, T1 > 80 ? 'T ＞ mg' : 'T = mg', { a: 'end', c: K.red, s: 25 })); return svg(pn(150, '越升越快', 150, 104) + pn(440, '等速上升', 196, 70) + L(296, 50, 296, 360, K.line, 3, '6 8') + T(300, 400, '起重機吊貨物', { c: K.mut })); };

  F['spring.ex'] = () => svg(R(60, 50, 380, 14, '#7E88A8', null, 5) + spring(150, 64, 190, '#A9A1F2') + T(150, 234, '還沒掛', { c: K.mut }) + spring(330, 64, 262) + box(286, 262, 88, 72, '1 kg', 26) + L(168, 190, 470, 190, '#9AA5C6', 3, '6 8') + L(352, 262, 470, 262, '#9AA5C6', 3, '6 8') + dim(456, 190, 456, 262, '', K.blue) + pre(T(476, 234, '伸長 ？', { a: 'start', c: K.blue })) + ans(T(476, 234, '5 cm', { a: 'start', c: K.blue, s: 27 })) + T(512, 116, 'k = 200 N/m', { s: 21 }) + at(1, A(330, 336, 330, 400, K.navy, 9) + T(350, 388, '重力 10 N', { a: 'start', c: K.navy })) + at(2, A(272, 300, 272, 236, K.red, 9) + T(258, 292, '彈力 10 N', { a: 'end', c: K.red })));
  F['spring.0'] = () => { const X = [120, 300, 480], E = [210, 286, 142]; return svg(R(40, 60, 520, 14, '#7E88A8', null, 5) + L(60, 210, 560, 210, '#9AA5C6', 3, '6 8') + X.map((x, i) => spring(x, 74, E[i], i ? K.brand : '#A9A1F2') + C(x, E[i] + 14, 16, '#F9A36E', '#A84A1C')).join('') + ['原來的長度', '拉長', '壓短'].map((t, i) => T(X[i], 352, t, { s: 25 })).join('') + pre(T(390, 396, '彈力往哪邊？多大？', { c: K.red, s: 24 })) + ans(A(332, 300, 332, 232, K.red, 9) + A(512, 156, 512, 224, K.red, 9) + T(300, 396, '變形越多，彈力越大，方向相反', { c: K.red, s: 24 }))); };
  F['spring.1'] = () => svg(R(-200, 290, 1000, 40, '#D9CDBB', null, 0) + L(-200, 290, 800, 290, '#A08B6C', 5) + box(230, 180, 140, 110, '50 N', 32) + A(146, 236, 226, 236, K.red, 10) + T(160, 212, '推力 5 N', { c: K.red, s: 25 }) + pill(300, 128, '沒有動', K.ink, '#fff', 24) + T(300, 376, '最大靜摩擦力 15 N', { s: 24, c: K.mut }) + pre(T(476, 276, '摩擦力 ？', { c: K.navy, s: 26 })) + ans(A(452, 282, 374, 282, K.navy, 10) + T(486, 256, '摩擦力 5 N', { c: K.navy, s: 26 })));
  F['spring.2'] = () => svg(R(-200, 128, 1000, 26, '#D9CDBB', null, 0) + L(-200, 128, 800, 128, '#A08B6C', 4) + box(130, 62, 90, 66, '木塊', 23) + A(220, 95, 262, 95, '#E3A58B', 8) + A(270, 95, 334, 95, '#D47C57', 8) + A(342, 95, 440, 95, K.red, 8) + T(330, 58, '拉力從零慢慢變大', { c: K.red, s: 24 }) + P('M100 190V376H540', K.mut, 4) + T(116, 202, '摩擦力', { a: 'start', c: K.navy }) + T(540, 406, '拉力', { a: 'end', c: K.red }) + pre(T(330, 296, '圖會長什麼樣子？', { s: 25 })) + ans(P('M100 376L320 236V262H530', K.brand, 6) + T(196, 262, '還沒動', { s: 22 }) + T(440, 244, '滑動了，變小一點', { s: 22, c: K.red })));

  const W = '#fff', wt = (x, y, s, o) => T(x, y, s, Object.assign({ c: W }, o));
  F['orbit.ex'] = () => svg(sky() + star(130, 210, 20, K.yel) + wt(130, 268, '恆星', { s: 22, c: '#FFE39A' }) + C(130, 210, 92, 'none', '#6FC0FF', 3) + C(130, 210, 368, 'none', '#A59BFF', 3) + L(130, 210, 222, 210, '#6FC0FF', 3, '5 7') + C(222, 210, 14, '#6FC0FF', W) + wt(246, 218, 'B', { s: 28, a: 'start' }) + wt(180, 196, 'r', { s: 26, c: '#BFE2FF' }) + P('M130 210L480 324', '#A59BFF', 3, null, '5 7') + C(480, 324, 17, '#A59BFF', W) + wt(506, 334, 'A', { s: 28, a: 'start' }) + wt(368, 262, '4r', { s: 28, c: '#CFC8FF' }) + pre(wt(340, 80, '週期比 A：B = ？', { s: 27 })) + at(2, wt(300, 396, 'T² 的比 = 64：1', { s: 24, c: '#FFE39A' })) + ans(wt(340, 80, '週期比 A：B = 8：1', { s: 28, c: '#FFE39A' })), true);
  const el = (o) => `<ellipse cx="290" cy="215" rx="230" ry="150" fill="none" stroke="#A59BFF" stroke-width="4"/>` + (o || '');
  F['orbit.0'] = () => svg(sky() + el() + B('happy', 120, 142, 70) + pre([[290, 215], [464, 215]].map(p => C(p[0], p[1], 22, 'none', K.yel, 4)).join('') + wt(290, 224, '？', { s: 27 }) + wt(464, 224, '？', { s: 27 }) + wt(290, 276, '正中心', { s: 22 }) + wt(450, 276, '偏一邊', { s: 22 }) + wt(290, 398, '太陽在哪裡？', { s: 26 })) + ans(star(464, 215, 24, K.yel) + C(290, 215, 5, W) + wt(290, 250, '中心', { s: 22 }) + wt(446, 278, '焦點', { s: 24, c: '#FFE39A' })), true);
  F['orbit.1'] = () => svg(sky() + el(star(464, 215, 22, K.yel)) + C(520, 215, 13, '#FF9A6B', W) + C(60, 215, 13, '#8DB8FF', W) + wt(524, 300, '近日點', { s: 24, c: '#FFB48F' }) + wt(82, 300, '遠日點', { s: 24, c: '#B9D3FF' }) + pre(wt(290, 200, '哪裡跑得比較快？', { s: 25 })) + ans(A(520, 198, 520, 90, '#7FE0C8', 9) + A(60, 232, 60, 270, '#7FE0C8', 9) + wt(400, 118, '快', { s: 30, c: '#7FE0C8' }) + wt(112, 200, '慢', { s: 30, c: '#7FE0C8' })), true);
  const earth = (x, y, r) => C(x, y, r, '#4C9BFF', '#BFE2FF', 3) + P(`M${x - r * .5} ${y - r * .4}q${r * .3} -${r * .3} ${r * .6} 0q-${r * .1} ${r * .4} -${r * .4} ${r * .3}Z`, null, 0, '#7BD19B');
  F['orbit.2'] = () => svg(sky() + earth(300, 560, 250) + `<path d="M-60 372A400 400 0 0 1 660 372" fill="none" stroke="#A59BFF" stroke-width="3" stroke-dasharray="6 9"/>` + R(196, 100, 208, 116, '#2A2F5E', '#C6CEE6', 24, 5) + [[96, 'M196 158H176'], [444, 'M404 158H424']].map(p => R(p[0], 128, 60 + 20, 60, '#5C7BE8', '#C6CEE6', 4)).join('') + rot(-24, 300, 160, B('happy', 300, 206, 92)) + wt(280, 60, '太空站裡，水宮鳥飄起來了', { s: 24 }) + wt(300, 386, '地球', { s: 26, halo: false }) + pre(wt(300, 268, '為什麼會飄？', { s: 26 })) + ans(A(250, 222, 250, 284, '#FF9A6B', 8) + A(350, 222, 350, 284, '#FF9A6B', 8) + wt(300, 308, '人和太空站被引力拉著一起落下', { s: 23, c: '#FFB48F' })), true);
  F['orbit.3'] = () => svg(sky() + earth(270, 215, 42) + C(270, 215, 92, 'none', '#6FC0FF', 3) + C(270, 215, 178, 'none', '#A59BFF', 3) + C(362, 215, 13, '#6FC0FF', W) + C(448, 215, 13, '#A59BFF', W) + wt(388, 252, '甲', { s: 27 }) + wt(480, 252, '乙', { s: 27 }) + pre(wt(500, 120, '誰跑得快？', { s: 24 }) + wt(500, 330, '誰繞得久？', { s: 24 })) + ans(A(362, 198, 362, 96, '#7FE0C8', 9) + A(448, 198, 448, 144, '#7FE0C8', 9) + wt(520, 120, '甲比較快', { s: 24, c: '#7FE0C8' }) + wt(520, 330, '乙繞得久', { s: 24, c: '#FFE39A' })), true);
})();
;
/* js/figs/ch4-6.js */
/*
 * 例題與題庫題的情境圖：第 4 章 電與磁的統一、第 5 章 能量、第 6 章 量子現象。
 * 工具在 wave-lab/js/figs.js。ans() 是答完才出現的部分，圖上不能先洩漏答案。
 */
(function () {
  const H = WL.figKit, { K, T, L, P, C, R, A, B, ball, dim, pill, q, ans, pre, at, g, rot, N, sin, arc, spring, nucleus, box, therm, flame, star, svg, sky } = H, F = WL.figs, W = '#fff', wt = (x, y, s, o) => T(x, y, s, Object.assign({ c: W }, o));
  const card = (x, y, w, h, s) => R(x, y, w, h, W, K.line, 16) + (s || ''), elec = (x, y, r) => C(x, y, r || 9, K.blue, W, 2.5), VIO = '#7A3FE0';
  const magnet = (x, y, w, h, up, dn) => R(x - w / 2, y, w, h / 2, '#2F56D6', null, 5) + R(x - w / 2, y + h / 2, w, h / 2, '#D43A2B', null, 5) + T(x, y + h * .25 + 10, up, { c: W, s: 28, halo: false }) + T(x, y + h * .75 + 10, dn, { c: W, s: 28, halo: false });
  const needle = (x, y, a, r) => C(x, y, r + 12, W, K.line, 4) + rot(a, x, y, P(`M${x - 9} ${y}L${x} ${y - r}L${x + 9} ${y}Z`, null, 0, '#E5412F'), P(`M${x - 9} ${y}L${x} ${y + r}L${x + 9} ${y}Z`, null, 0, '#8D97B4'));

  // ---------- 第 4 章：電與磁 ----------
  F['induct.ex'] = () => svg(magnet(260, 40, 62, 150, 'S', 'N') + A(330, 70, 330, 168, K.brand, 9) + T(350, 126, '往下靠近', { a: 'start', c: K.brand }) + `<ellipse cx="260" cy="312" rx="150" ry="42" fill="none" stroke="#F07F45" stroke-width="13"/>` + T(260, 398, '水平放著的線圈') + pre(T(490, 206, '線圈上方是', { s: 23 }) + T(490, 240, 'N 還是 S？', { s: 25, c: K.red })) + at(1, T(110, 230, '磁場在增加', { c: K.mut })) + ans(C(260, 262, 26, '#D43A2B', W, 4) + T(260, 272, 'N', { c: W, s: 30, halo: false }) + T(480, 206, '上方是 N 極', { s: 25, c: K.red }) + T(480, 240, 'N 對 N，互相推開', { s: 22 })));
  // 一條線繞在圓筒上：後半圈淺色先畫，圓筒蓋上去，前半圈深色最後畫
  const coilG = (x, y) => { const p = 24, n = 4, r = 50, half = i => { let d = ''; for (let k = 0; k <= 12; k++) { const a = (i + k / 24) * Math.PI * 2; d += `${k ? 'L' : 'M'}${(x - 8 + p * (i + k / 24) + 4.5 * Math.sin(a)).toFixed(1)} ${(y + r * Math.cos(a)).toFixed(1)}`; } return d; }, l = x - 8, e = l + p * n;
    return N(n, i => P(half(i + .5), '#DDA07C', 5)) + P(`M${l - 14} ${y - r + 3}H${e + 14}A8 ${r - 3} 0 0 1 ${e + 14} ${y + r - 3}H${l - 14}`, '#9FACCF', 2.5, 'rgba(226,233,250,.5)') + `<ellipse cx="${l - 14}" cy="${y}" rx="8" ry="${r - 3}" fill="#D5DEF3" stroke="#9FACCF" stroke-width="2.5"/>` + N(n, i => P(half(i), '#A84A1C', 9) + P(half(i), '#F07F45', 6.5)) + P(`M${l} ${y + r}V${y + 130}H${x + 14}M${e} ${y + r}V${y + 130}H${x + 66}`, '#F07F45', 6) + C(x + 40, y + 130, 30, W, '#8993B0', 4); };
  F['induct.0'] = () => svg(R(60, 128, 62, 48, '#2F56D6', null, 5) + R(122, 128, 62, 48, '#D43A2B', null, 5) + T(91, 162, 'S', { c: W, halo: false, s: 28 }) + T(153, 162, 'N', { c: W, halo: false, s: 28 }) + coilG(330, 152) + pre(L(370, 290, 370, 264, K.or, 5) + T(370, 346, '沒有電流', { c: K.mut }) + T(270, 68, '怎樣才會有電流？', { s: 27 })) + ans(L(370, 290, 386, 266, K.or, 5) + A(190, 152, 290, 152, K.brand, 9) + T(270, 68, '磁場要「變化」，才有電流', { s: 26, c: K.red }) + T(370, 346, '有電流！', { c: K.red }) + T(150, 224, '磁鐵動起來', { c: K.brand })) + B('think', 510, 380, 110));
  F['induct.1'] = () => svg(R(90, 268, 330, 90, '#5B6685', '#3B4460', 16) + T(255, 322, '讀卡機', { c: W, halo: false, s: 26 }) + rot(-5, 255, 150, R(130, 104, 250, 92, '#DCE8FF', K.blue, 14) + R(152, 120, 218, 60, 'none', '#F07F45', 9, 5) + R(164, 131, 194, 38, 'none', '#F07F45', 6, 4) + R(246, 140, 30, 22, K.ink, null, 4)) + T(255, 72, '卡片：沒有電池，只有線圈和晶片', { s: 23 }) + pre(T(500, 226, '電從哪來？', { s: 24, c: K.red }) + B('think', 500, 356, 108)) + ans([180, 255, 330].map(x => A(x, 262, x, 206, K.brand, 7)).join('') + T(500, 214, '變化的磁場', { c: K.brand, s: 24 }) + T(500, 248, '讓線圈有電流', { c: K.red, s: 24 }) + B('joy', 500, 366, 104)));
  // 導線在上、磁針在下（從上往下看，上方是北）：電流向北時，導線下方磁場向西，N 極偏西
  F['induct.2'] = () => { const one = (x, t, up, s) => card(x - 124, 74, 248, 292) + T(x, 58, t, { s: 25 }) + s + (up ? A(x, 340, x, 96, K.or, 11) : A(x, 100, x, 344, K.or, 11)); return svg(one(150, '電流向北', true, needle(150, 220, -38, 54)) + one(430, '電流向南', false, pre(needle(430, 220, 0, 54) + q(498, 158, 24)) + ans(needle(430, 220, 38, 54))) + T(34, 398, '從上往下看，紅色是磁針的 N 極', { a: 'start', s: 22, c: K.mut }) + ans(T(504, 398, '偏向相反', { c: K.red, s: 24 }))); };

  const plug = { dry: (x, y) => P(`M${x - 34} ${y - 22}h52v34h-52a17 17 0 0 1 0 -34zM${x - 22} ${y + 12}l-8 34h20l6 -34`, K.mut, 4, W), pot: (x, y) => P(`M${x - 24} ${y - 30}h48l7 70h-62z`, K.mut, 4, W) + P(`M${x + 26} ${y - 16}q26 4 14 42`, K.mut, 4), mic: (x, y) => R(x - 42, y - 26, 84, 58, W, K.mut, 8, 4) + R(x - 32, y - 16, 48, 38, '#DCE8FF', K.mut, 5, 3) + C(x + 29, y - 8, 4, K.mut) + C(x + 29, y + 8, 4, K.mut), lamp: (x, y) => C(x, y - 6, 24, '#FFE9A8', '#B98300', 4) + R(x - 10, y + 18, 20, 16, '#9AA6C6', null, 3), tv: (x, y) => R(x - 42, y - 28, 84, 54, '#3B4460', K.ink, 7, 4) + L(x - 20, y + 34, x + 20, y + 34, K.ink, 5), fri: (x, y) => R(x - 24, y - 40, 48, 78, W, K.mut, 7, 4) + L(x - 24, y - 12, x + 24, y - 12, K.mut, 4) };
  const kitchen = (w) => L(36, 96, 560, 96, K.or, 7) + R(100, 70, 78, 52, W, K.ink, 10, 4) + ['dry', 'pot', 'mic'].map((k, i) => { const x = 250 + i * 118; return L(x, 96, x, 196, K.or, 5) + plug[k](x, 226) + T(x, 300, ['吹風機', '電熱水瓶', '微波爐'][i], { s: 22 }) + (w ? T(x, 330, ['1200 W', '800 W', '1100 W'][i], { c: K.red, s: 22 }) : ''); }).join('');
  F['home.ex'] = () => svg(kitchen(true) + T(139, 104, '20 A', { halo: false, s: 24 }) + T(139, 152, '開關', { s: 22 }) + T(54, 62, '110 V', { s: 23, c: K.or.replace('#FF793F', K.red) }) + pre(T(300, 390, '總電流 ？ A　會跳電嗎？', { s: 26 })).replace('class="pre"', 'class="pre p2"') + at(1, T(110, 260, '共 3100 W', { c: K.brand, s: 24 })) + at(2, R(100, 362, 400, 40, '#F6F8FF', null, 0) + T(300, 390, '總電流約 28 A', { s: 26, c: K.brand })) + ans(R(100, 362, 400, 40, '#F6F8FF', null, 0) + T(300, 390, '約 28 A ＞ 20 A，跳電', { s: 27, c: K.red })));
  F['home.0'] = () => { const X = [230, 350, 470]; return svg(P('M50 200L300 66L550 200', '#B98A5E', 12) + R(80, 196, 440, 190, '#FFF8EC', '#D9C4A0', 6) + ['lamp', 'tv', 'fri'].map((k, i) => plug[k](X[i], 310)).join('') + ['電燈', '電視', '冰箱'].map((s, i) => T(X[i], 379, s, { s: 22 })).join('') + R(98, 268, 62, 62, W, K.ink, 8, 4) + T(129, 308, '電源', { s: 22, halo: false }) + pre(T(350, 244, '電線要怎麼接？', { s: 25, c: K.brand })) + ans(P('M128 268V222H470M128 330V352H470', K.or, 5) + X.map((x, i) => L(x, 222, x, [280, 282, 270][i], K.or, 5) + L(x, [344, 344, 348][i], x, 352, K.or, 5)).join('') + pill(300, 146, '並聯：各走各的路', K.yel, K.ink, 24))); };
  F['home.1'] = () => svg(kitchen(false) + P('M126 100L150 84', K.red, 7) + C(120, 102, 5, K.ink) + C(160, 102, 5, K.ink) + pill(139, 160, '跳電', K.red, W, 23) + pre(T(300, 380, '三台一起開，為什麼就跳電？', { s: 26 })) + ans([250, 368, 486].map(x => A(x + 16, 112, x + 16, 180, K.brand, 7)).join('') + A(190, 50, 236, 50, K.brand, 14) + T(250, 60, '電流加在一起，太大了', { a: 'start', c: K.brand, s: 24 }) + T(300, 380, '總電流超過安全上限', { s: 27, c: K.red })));
  F['home.2'] = () => svg(R(60, 58, 80, 58, W, K.ink, 10, 4) + T(100, 96, '開關', { halo: false, s: 24 }) + P('M20 86H60M140 86H200V200', K.or, 6) + R(164, 200, 350, 42, W, K.ink, 14, 4) + [230, 340, 450].map((x, i) => R(x - 16, 211, 32, 20, '#DCE3F5', K.mut, 5, 3) + L(x, 240, x, 276, K.ink, 5) + plug[['dry', 'pot', 'mic'][i]](x, 310)).join('') + T(100, 226, '延長線') + pre(T(290, 396, '這樣接，安全嗎？', { s: 27 })) + ans(flame(192, 200, .9) + T(236, 150, '電流全部經過這一條，會發熱', { a: 'start', c: K.red, s: 22 }) + T(290, 396, '電器越多，總電流越大', { s: 26, c: K.red }) + T(156, 64, '串聯在主線上', { a: 'start', c: K.brand, s: 22 })));

  const dish = (x, y) => P(`M${x - 34} ${y - 50}Q${x} ${y - 6} ${x + 34} ${y - 50}`, W, 6, '#C6CEE6') + L(x, y - 28, x, y, W, 6) + L(x, y - 28, x, y - 60, W, 4);
  F['em.ex'] = () => svg(sky() + R(-400, 190, 1400, 90, 'rgba(110,170,255,.35)', null, 0) + R(-400, 370, 1400, 200, '#4E9E6B', null, 0) + wt(570, 244, '大氣', { a: 'end', s: 24 }) + ['可見光', '無線電波', '紅外線', 'X 射線'].map((s, i) => { const x = 86 + i * 118, c = ['#FFE39A', '#9CCBF2', '#FF9A6B', '#D9B8FF'][i]; return wt(x, 58, s, { s: 23, c }) + L(x, 76, x, 180, c, 6, '1 11') + pre(wt(x, 246, '？', { s: 30, c })) + ans(i < 2 ? A(x, 190, x, i ? 306 : 340, c, 7) : L(x - 16, 212, x + 16, 244, '#FF6B57', 8) + L(x + 16, 212, x - 16, 244, '#FF6B57', 8)); }).join('') + dish(204, 370) + rot(-35, 86, 352, R(56, 340, 60, 22, W, null, 5)) + R(470, 122, 60, 30, '#5C7BE8', W, 4) + R(546, 122, 30, 30, '#5C7BE8', W, 4) + wt(520, 106, '太空望遠鏡', { s: 21 }) + wt(420, 402, '地面', { s: 24, halo: false }), true);
  F['em.0'] = () => { const X = i => 84 + i * 144; return svg(T(270, 66, '依頻率排排看', { s: 27 }) + pre(['可見光', 'X 射線', '無線電波', '紅外線'].map((s, i) => card(X(i) - 64, 104, 128, 62, T(X(i), 144, s, { halo: false }))).join('')) + A(40, 330, 560, 330, K.brand, 8) + T(40, 372, '頻率低', { a: 'start', c: K.brand }) + T(560, 372, '頻率高', { a: 'end', c: K.brand }) + pre([0, 1, 2, 3].map(i => R(X(i) - 60, 224, 120, 62, W, '#A9A1F2', 14) + T(X(i), 266, '？', { s: 30, c: K.mut })).join('')) + ans(['無線電波', '紅外線', '可見光', 'X 射線'].map((s, i) => card(X(i) - 64, 224, 128, 62, T(X(i), 264, s, { halo: false, c: K.red })) + sin(X(i) - 56, X(i) + 56, 168, 26, [110, 56, 28, 10][i], K.brand, 4)).join(''))); };
  F['em.1'] = () => svg(sky() + wt(270, 60, '真空中，同時出發', { s: 26 }) + L(96, 90, 96, 350, W, 4, '8 8') + L(520, 90, 520, 350, K.yel, 4, '8 8') + sin(110, 330, 160, 34, 150, '#9CCBF2', 6) + sin(110, 330, 290, 18, 14, '#D9B8FF', 4) + wt(220, 224, '無線電波', { s: 24, c: '#9CCBF2' }) + wt(220, 344, 'X 射線', { s: 24, c: '#D9B8FF' }) + pre(wt(430, 236, '誰先到？', { s: 26, c: K.yel })) + ans(A(340, 160, 512, 160, '#9CCBF2', 8) + A(340, 290, 512, 290, '#D9B8FF', 8) + wt(424, 236, '一樣快：光速 c', { s: 25, c: K.yel })), true);
  F['em.2'] = () => { const X = [106, 300, 494], D = ['X 射線', '太陽光', '微波']; return svg(X.map((x, i) => card(x - 90, 90, 180, 220, T(x, 292, D[i], { halo: false, s: 25 }))).join('') + R(60, 122, 92, 130, '#20253C', null, 8) + [0, 1, 2, 3].map(i => L(78 + i * 19, 184 - [16, 26, 26, 14][i], 82 + i * 16, 206, '#DCE8FF', 8)).join('') + R(82, 208, 48, 26, '#DCE8FF', null, 8) + star(256, 150, 20, K.yel) + sin(282, 326, 166, 8, 16, K.or, 4) + C(350, 194, 22, '#4C9BFF', '#1B3F9E') + T(300, 256, '中間是真空', { s: 21, c: K.mut, halo: false }) + g(494, 178, 1.25, plug.mic(0, 0)) + T(300, 62, '電磁波的性質和用途', { s: 26 }) + pre(T(300, 372, '哪些說法是對的？', { s: 25 })) + ans(T(106, 346, '穿透力強', { c: K.red }) + T(300, 346, '不需要介質', { c: K.red }) + T(494, 346, '也是電磁波', { c: K.red }) + T(300, 394, '頻率越高，一個光子的能量越大', { c: K.brand, s: 24 }))); };

  // ---------- 第 4 章：波 ----------
  const shake = (x, y) => B('happy', x, y, 84), water = y => `<rect x="-300" y="${y}" width="1200" height="600" fill="#BFE0FA"/>`;
  F['wave.ex'] = () => { let d = 'M-200 560'; for (let x = -200; x <= 800; x += 5) d += `L${x} ${(250 - 34 * Math.cos((x - 120) / 260 * 6.28319)).toFixed(1)}`; return svg(P(d + 'L800 560Z', '#3F8FD6', 5, '#BFE0FA') + dim(120, 184, 380, 184, '波長 2 m', K.blue) + A(420, 160, 520, 160, K.brand, 8) + C(76, 92, 40, W, K.brand, 5) + L(76, 92, 76, 66, K.ink, 5) + T(130, 100, '上下一次要 0.5 秒', { a: 'start' }) + pre(T(300, 372, '波速 = ？', { s: 28, halo: false, c: K.navy })) + at(1, T(440, 100, '1 秒 2 次', { c: K.red, a: 'start', s: 24 })) + ans(T(300, 372, '波速 = 4 m/s', { s: 29, halo: false, c: K.navy }))); };
  F['wave.0'] = () => svg(shake(64, 250) + sin(110, 540, 210, 52, 172, K.brand, 7) + dim(153, 126, 325, 126, '波長 λ', K.blue) + A(400, 126, 500, 126, K.grn, 8) + T(450, 104, '波速 v', { c: K.grn }) + A(40, 150, 40, 116, K.red, 6) + A(40, 262, 40, 296, K.red, 6) + T(26, 336, '1 秒甩 f 次', { a: 'start', c: K.red }) + pre(T(330, 360, 'v、f、λ 有什麼關係？', { s: 26 })) + ans(T(330, 344, '1 秒前進 f 個波長', { s: 25 }) + T(330, 388, 'v = f × λ', { s: 32, c: K.red })));
  F['wave.1'] = () => svg(shake(60, 250) + sin(106, 550, 210, 60, 176, K.brand, 7) + A(400, 92, 520, 92, K.brand, 8) + T(390, 100, '波往右', { a: 'end', c: K.brand }) + C(194, 210, 14, K.or, W, 4) + T(194, 330, '繩上的一點', { c: K.red }) + pre(T(300, 390, '這一點會怎麼動？', { s: 26 })) + ans(A(194, 186, 194, 134, K.red, 8) + A(194, 234, 194, 288, K.red, 8) + T(300, 390, '只在原地上下動，不跟著走', { s: 26, c: K.red })));
  F['wave.2'] = () => svg(L(20, 210, 300, 210, '#C6CEE6', 3, '4 8') + sin(24, 300, 210, 44, 138, K.brand, 5) + L(300, 110, 300, 310, K.mut, 3, '7 8') + T(160, 100, '細繩', { s: 26 }) + T(440, 100, '粗繩', { s: 26 }) + A(108, 300, 212, 300, K.grn, 7) + T(160, 338, '快', { c: K.grn, s: 25 }) + A(400, 300, 456, 300, K.grn, 7) + T(428, 338, '慢', { c: K.grn, s: 25 }) + pre(L(304, 210, 580, 210, '#4133C4', 12) + q(440, 210, 28) + T(300, 392, '進到粗繩，波長和頻率呢？', { s: 25 })) + ans(sin(300, 580, 210, 34, 70, '#4133C4', 12) + T(300, 392, '頻率不變，波長變短', { s: 27, c: K.red })));
  const D2 = a => a * Math.PI / 180, ray = (x, y, a, l, inn, c) => { const X = x + l * Math.sin(D2(a)), Y = y - l * Math.cos(D2(a)); return inn ? A(X, Y, (X + x) / 2, (Y + y) / 2, c, 7) + L((X + x) / 2, (Y + y) / 2, x, y, c, 7) : A(x, y, X, Y, c, 7); };
  const lab2 = (a, b) => T(40, 66, a, { a: 'start', s: 25, c: K.mut }) + T(40, 396, b, { a: 'start', s: 25, c: '#1F5E96', halo: false }), normal = L(300, 40, 300, 400, '#6B7796', 3, '8 9') + T(312, 54, '法線', { a: 'start', s: 21, c: K.mut });
  F['refract.ex'] = () => svg(water(220) + normal + lab2('空氣（光比較快）', '水') + ray(300, 220, 210, 190, true, K.red) + arc(300, 220, 74, 90, 120, K.red) + T(273, 342, '30°', { c: K.red, s: 25, halo: false }) + at(1, T(560, 330, '變快了', { a: 'end', c: K.grn, halo: false })) + pre(L(300, 220, 380, 81, '#C98A72', 5, '3 11') + q(400, 108, 24) + T(560, 180, '往哪邊偏？', { a: 'end' })) + ans(L(300, 220, 385, 73, '#D9B4A6', 4, '3 11') + ray(300, 220, 41.7, 190, false, K.red) + arc(300, 220, 92, -90, -48.300, K.red) + T(566, 170, '偏離法線', { a: 'end', c: K.red, s: 25 })));
  F['refract.0'] = () => svg(R(-300, 300, 1200, 22, '#9AB4DA', '#5B6685', 0) + N(16, i => L(20 + i * 38, 336, 4 + i * 38, 354, '#8993B0', 3)) + L(300, 50, 300, 300, '#6B7796', 3, '8 9') + T(312, 64, '法線', { a: 'start', s: 21, c: K.mut }) + ray(300, 300, -42, 290, true, K.red) + arc(300, 300, 86, -132, -90, K.red) + T(208, 232, '入射角', { c: K.red, a: 'end' }) + pre(q(440, 170, 28) + T(300, 396, '反射光會往哪裡走？', { s: 26 })) + ans(ray(300, 300, 42, 270, false, K.brand) + arc(300, 300, 86, -90, -48, K.brand) + T(392, 232, '反射角', { c: K.brand, a: 'start' }) + T(300, 396, '兩個角一樣大', { s: 27, c: K.red })) + T(84, 290, '鏡面', { s: 22, c: K.mut }));
  F['refract.1'] = () => svg(water(220) + normal + lab2('空氣', '水') + ray(300, 220, -50, 220, true, K.red) + L(300, 220, 420, 321, '#D9A08C', 4, '3 11') + ray(300, 220, 180 - 35.2, 190, false, K.red) + T(480, 340, '沒轉彎的話', { a: 'start', s: 21, halo: false, c: K.mut }) + pre(T(560, 160, '為什麼會轉彎？', { a: 'end', s: 25 })) + ans(T(560, 160, '光在這裡快', { a: 'end', c: K.grn, s: 25 }) + T(150, 300, '光在水裡慢', { c: K.red, s: 25, halo: false })));
  F['refract.2'] = () => { const fr = (x, y, a, n, gap, c) => N(n, i => { const d = (i + .5) * gap, X = x + d * Math.sin(D2(a)), Y = y - d * Math.cos(D2(a)); return rot(a, X, Y, L(X - 36, Y, X + 36, Y, c, 5)); }); return svg(water(220) + normal + T(40, 206, '空氣（快）', { a: 'start', s: 25, c: K.mut }) + T(40, 396, '水（慢）', { a: 'start', s: 25, c: '#1F5E96', halo: false }) + fr(300, 220, -50, 5, 42, K.red) + ray(300, 220, -50, 230, true, '#E9A58C') + ray(300, 220, 144.8, 190, false, '#E9A58C') + pre(q(404, 330, 26) + T(566, 150, '線和線的間隔是波長', { a: 'end', s: 22, c: K.red })) + ans(fr(300, 220, 144.8, 6, 31.5, K.navy) + T(566, 150, '波長、波速變了', { a: 'end', s: 25, c: K.red }) + T(566, 182, '頻率沒有變', { a: 'end', s: 25, c: K.grn }))); };

  // 雙狹縫：S1、S2 到螢幕上一點
  const slits = (o) => R(150, 40, 14, 116, K.ink, null, 2) + R(150, 176, 14, 58, K.ink, null, 2) + R(150, 254, 14, 116, K.ink, null, 2) + R(500, 40, 14, 330, '#12152A', null, 3) + sin(24, 134, 205, 16, 30, K.or, 5) + T(74, 170, '光') + (o || '');
  F['fringe.ex'] = () => svg(slits(L(164, 166, 500, 100, K.blue, 5) + L(164, 244, 500, 100, K.red, 5) + T(300, 400, '兩條路差 1.5 個波長', { s: 26, c: K.brand }) + pre(q(507, 100, 24) + T(560, 60, 'P 點', { s: 23 }) + T(556, 150, '亮？', { s: 23 }) + T(556, 180, '暗？', { s: 23 }))) + at(1, sin(200, 420, 318, 15, 60, K.blue, 5) + sin(200, 420, 350, 15, 60, K.red, 5, Math.PI)) + ans(C(507, 100, 14, K.ink, K.yel, 4) + T(556, 60, '暗紋', { s: 25, c: K.red }) + T(500, 340, '', {}) + T(100, 344, '峰對谷', { c: K.red })));
  F['fringe.0'] = () => svg(slits(L(164, 166, 500, 118, K.blue, 5) + L(164, 244, 500, 118, K.red, 5) + R(494, 104, 26, 28, '#FFE76A', '#B98300', 6) + T(556, 126, '亮紋', { s: 25 }) + pre(T(300, 400, '亮紋的地方，兩條路差多少？', { s: 26 })) + ans(sin(200, 420, 318, 15, 60, K.blue, 5) + sin(200, 420, 350, 15, 60, K.red, 5) + T(100, 344, '峰對峰', { c: K.red }) + T(300, 402, '差 0、1、2…個波長（整數倍）', { s: 26, c: K.red }))));
  F['fringe.1'] = () => svg(slits(P('M170 166L500 60M170 166L500 210M170 244L500 200M170 244L500 350', '#F3B49C', 4)) + R(494, 40, 60, 330, '#12152A', null, 5) + N(9, i => R(498, 56 + i * 35, 52, 17, K.or, null, 5)) + pre(T(330, 400, '兩道光疊起來，為什麼有的地方是暗的？', { s: 24 })) + ans(A(440, 116, 490, 116, K.brand, 6) + T(430, 124, '光加光，變暗', { a: 'end', c: K.brand, s: 25 }) + T(300, 400, '只有波才會互相抵消', { s: 27, c: K.red })));

  const rbc = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="30" ry="19" fill="#E5574A" stroke="#A3271C" stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="13" ry="7" fill="#C23C30"/>`;
  const arcs = (x, y, rs, a, b, c, w) => rs.map(r => arc(x, y, r, a, b, c, w || 4)).join('');
  F['doppler.ex'] = () => svg(R(-200, 250, 1000, 90, '#FBD3CC', '#D9857A', 0) + rot(35, 108, 160, R(78, 96, 60, 112, '#5B6685', '#3B4460', 14)) + T(200, 104, '探頭', { s: 25 }) + arcs(80, 205, [44, 72, 100], 12, 52, K.blue) + rbc(420, 295) + rbc(530, 312) + A(382, 295, 270, 295, K.red, 8) + T(420, 232, '紅血球迎向探頭流動', { s: 23 }) + at(2, T(330, 180, '波被擠短', { c: K.brand })) + pre(T(300, 392, '反射回來的頻率變高還是變低？', { s: 25 })) + ans(T(300, 392, '頻率變高', { s: 29, c: K.red })));
  const amb = (x, y) => R(x - 70, y - 78, 140, 62, W, '#8993B0', 12, 4) + R(x + 24, y - 66, 34, 26, '#CFE4FF', '#8993B0', 5) + R(x - 70, y - 42, 140, 9, '#E5412F', null, 0) + R(x - 34, y - 70, 9, 25, '#E5412F', null, 2) + R(x - 42, y - 62, 25, 9, '#E5412F', null, 2) + R(x - 6, y - 90, 24, 12, K.blue, null, 5) + C(x - 40, y - 14, 14, K.ink) + C(x + 40, y - 14, 14, K.ink);
  F['doppler.0'] = () => svg(L(-100, 300, 700, 300, '#8993B0', 5) + amb(180, 300) + A(130, 92, 240, 92, K.red, 8) + T(180, 150, '喔咿喔咿', { s: 24, c: K.red }) + B('wow', 520, 300, 116) + pre(T(300, 372, '越來越近，聽起來音調變高。為什麼？', { s: 25 })) + ans([0, 1, 2, 3, 4].map(i => arc(180 - i * 26, 235, 92 + i * 46, -34, Math.asin(58 / (92 + i * 46)) * 57.3, K.brand, 4)).join('') + [0, 1].map(i => arc(180 - i * 26, 235, 92 + i * 46, 160, 204, K.brand, 4)).join('') + T(300, 366, '前面的波被擠在一起', { s: 25, c: K.brand }) + T(300, 402, '波長變短，頻率變高', { s: 26, c: K.red })));
  const spk = (x, y) => P(`M${x - 34} ${y - 18}h22l30 -26v88l-30 -26h-22z`, K.ink, 4, '#9AA6C6');
  F['doppler.1'] = () => svg(card(24, 84, 260, 220) + card(316, 84, 260, 220) + T(154, 340, '有空氣') + T(446, 340, '抽成真空') + spk(74, 194) + spk(366, 194) + N(36, i => C(124 + (i % 9) * 17 + (i * 7) % 5, 136 + Math.floor(i / 9) * 38, 5, '#8DB8FF')).replace('<circle', '<circle') + pre(q(284, 86, 20) + q(564, 86, 20) + T(300, 396, '聲音要靠什麼傳？', { s: 26 })) + ans(R(116, 118, 160, 154, W, null, 6) + N(60, i => { const x = (i % 15) * 10.5, k = 5 * Math.sin(x / 26 * 3.14159); return C(122 + x + k, 134 + Math.floor(i / 15) * 40, 5, K.blue); }) + T(446, 204, '傳不出去', { a: 'start', c: K.red, s: 23, halo: false }).replace('x="446"', 'x="420"') + T(300, 396, '要有介質；前後振動，有疏有密', { s: 25, c: K.red })));
  const spec = (y, sh, t) => `<rect x="150" y="${y}" width="420" height="58" rx="6" fill="url(#rb)"/>` + [70, 150, 190, 300].map(x => L(150 + x + sh, y + 2, 150 + x + sh, y + 56, '#111426', 6)).join('') + wt(136, y + 38, t, { a: 'end', s: 22 });
  F['doppler.2'] = () => svg('<defs><linearGradient id="rb"><stop offset="0" stop-color="#5B3BE8"/><stop offset=".3" stop-color="#1F9BD0"/><stop offset=".5" stop-color="#23A455"/><stop offset=".7" stop-color="#E8D400"/><stop offset="1" stop-color="#E5352B"/></linearGradient></defs>' + sky() + wt(270, 62, '同一種元素的譜線', { s: 25 }) + spec(96, 0, '實驗室') + spec(196, 46, '遠方星系') + wt(170, 290, '波長短', { s: 21, c: '#BFE2FF' }) + wt(550, 290, '波長長', { s: 21, c: '#FFB48F' }) + pre(wt(300, 372, '星系的線都往紅色那邊移，代表什麼？', { s: 24 })) + ans(A(222, 176, 264, 176, W, 5) + g(120, 356, 1, `<ellipse rx="50" ry="17" fill="#A59BFF" opacity=".7" transform="rotate(-18)"/>`, C(0, 0, 9, W)) + A(182, 356, 262, 356, '#FF9A6B', 8) + wt(280, 364, '正在遠離我們，波長變長', { a: 'start', s: 24, c: '#FFE39A' })), true);

  // ---------- 第 5 章 ----------
  F['energy.ex'] = () => svg(P('M110 90V350H500Z', '#7E88A8', 4, '#E2E8FF') + rot(33.7, 160, 124, box(130, 66, 66, 56, '2 kg', 21)) + dim(76, 90, 76, 350, '', K.blue) + T(64, 228, '5 m', { a: 'end', c: K.blue, s: 25 }) + T(200, 320, '光滑斜面', { s: 24, halo: false, c: K.mut }) + T(210, 72, '從靜止滑下', { a: 'start' }) + L(500, 350, 600, 350, '#7E88A8', 4) + pre(T(490, 296, '速率 ？', { s: 27, c: K.red })) + at(2, T(430, 170, '少掉的位能＝得到的動能', { s: 22, c: K.brand })) + ans(A(500, 330, 584, 330, K.red, 9) + T(500, 296, '10 m/s', { s: 29, c: K.red })));
  F['energy.0'] = () => svg(L(-100, 320, 700, 320, '#8993B0', 5) + box(150, 144, 86, 70, '箱子', 24) + B('happy', 193, 322, 116) + A(193, 142, 193, 62, K.red, 9) + T(218, 92, '往上的力', { a: 'start', c: K.red, s: 25 }) + A(274, 262, 500, 262, K.blue, 9) + T(388, 240, '水平往前走', { c: K.blue, s: 25 }) + pre(T(300, 384, '這個力有作功嗎？', { s: 27 })) + ans(T(300, 384, '力和移動方向垂直，不作功', { s: 27, c: K.red })));
  F['energy.1'] = () => { const X = [104, 300, 496, 200, 400], Y = [66, 66, 66, 238, 238], nm = ['火箭加速上升', '張傘等速下降', '光滑軌道', '煞車', '粗糙斜面']; const pic = [(x, y) => P(`M${x - 13} ${y + 82}V${y + 44}Q${x} ${y + 12} ${x + 13} ${y + 44}V${y + 82}Z`, K.mut, 4, W) + flame(x, y + 122, .62), (x, y) => P(`M${x - 38} ${y + 46}Q${x} ${y - 8} ${x + 38} ${y + 46}ZM${x - 38} ${y + 46}L${x} ${y + 84}L${x + 38} ${y + 46}`, K.red, 3.500, '#FFD2C2') + B('oops', x, y + 122, 42), (x, y) => P(`M${x - 62} ${y + 38}Q${x} ${y + 164} ${x + 62} ${y + 38}`, K.brand, 6) + C(x - 38, y + 62, 11, K.or, '#A84A1C'), (x, y) => L(x - 72, y + 104, x + 72, y + 104, '#8993B0', 4) + R(x - 34, y + 62, 68, 26, K.brand, null, 9) + C(x - 18, y + 92, 10, K.ink) + C(x + 18, y + 92, 10, K.ink) + P(`M${x - 66} ${y + 74}h18M${x - 72} ${y + 88}h22`, K.mut, 3), (x, y) => P(`M${x - 62} ${y + 34}V${y + 108}H${x + 66}Z`, '#A08B6C', 4, '#EADFCB') + rot(30, x - 14, y + 60, R(x - 32, y + 32, 38, 28, '#F9A36E', '#A84A1C', 4))]; return svg(T(250, 44, '哪一個的力學能一直不變？', { s: 25 }) + ans(R(X[2] - 96, Y[2] - 8, 192, 172, 'none', K.yel, 20, 7)) + X.map((x, i) => card(x - 90, Y[i], 180, 156, pic[i](x, Y[i]) + T(x, Y[i] + 146, nm[i], { s: 21, halo: false }))).join('')); };
  F['energy.2'] = () => svg(P('M50 110V340H330Z', '#A08B6C', 4, '#EADFCB') + rot(39.4, 150, 192, box(118, 132, 62, 54, '木箱', 21)) + A(196, 184, 256, 233, K.brand, 7) + T(210, 140, '速率一直一樣', { a: 'start', c: K.brand, s: 23 }) + T(130, 380, '粗糙斜面', { c: '#7A5A2E' }) + L(370, 340, 580, 340, K.mut, 4) + ['位能', '動能', '熱能'].map((s, i) => T(404 + i * 72, 374, s, { s: 22 })).join('') + pre([0, 1, 2].map(i => T(404 + i * 72, 312, '？', { s: 32, c: K.red })).join('')) + ans(R(382, 290, 44, 50, K.blue, null, 5) + T(404, 274, '變少', { c: K.blue, s: 21 }) + R(454, 306, 44, 34, K.or, null, 5) + T(476, 290, '不變', { c: K.red, s: 21 }) + R(526, 210, 44, 130, '#E5412F', null, 5) + T(548, 196, '變多', { c: '#B3261A', s: 21 })));

  const beaker = (x, y, w, h, t) => R(x + 4, y + h * .3, w - 8, h * .7 - 4, '#BFE0FA', null, 8) + P(`M${x} ${y}V${y + h - 12}q0 12 12 12h${w - 24}q12 0 12 -12V${y}`, K.mut, 5) + (t ? T(x + w / 2, y + h * .72, t, { s: 25, halo: false, c: '#1F5E96' }) : '');
  F['heat.ex'] = () => svg(beaker(170, 100, 190, 190, '水 100 g') + therm(396, 90, 172, .75) + T(424, 124, '80 °C', { a: 'start', c: K.red, s: 26 }) + T(424, 234, '20 °C', { a: 'start', c: K.blue, s: 26 }) + A(440, 212, 440, 138, K.red, 6) + flame(220, 366, 1) + flame(266, 370, 1.200) + flame(312, 366, 1) + T(84, 170, '比熱', { c: K.mut }) + T(84, 202, '1 cal/(g·°C)', { c: K.mut, s: 21 }) + at(1, T(462, 182, '升高 60 °C', { a: 'start', s: 22 })) + pre(T(300, 408, '需要多少熱量 ？', { s: 25 })) + ans(R(150, 384, 300, 34, '#F6F8FF', null, 0) + T(300, 408, '6000 cal', { s: 28, c: K.red })));
  F['heat.0'] = () => svg(box(190, 150, 150, 116, '', 0) + pre(T(265, 218, '某種物質', { s: 25, halo: false })) + ans(T(265, 218, '1 kg', { s: 34, halo: false })) + therm(390, 110, 150, .5) + flame(230, 344, 1.100) + flame(300, 344, 1.100) + pre(T(300, 396, '「比熱」是在說什麼？', { s: 27 }) + B('think', 500, 350, 120)) + ans(A(424, 214, 424, 140, K.red, 7) + T(442, 184, '升高 1 K', { a: 'start', c: K.red, s: 27 }) + T(300, 396, '要多少熱量，就是比熱', { s: 27, c: K.red })));
  F['heat.1'] = () => svg(R(120, 60, 360, 270, W, '#9AA5C6', 26, 8) + beaker(160, 96, 280, 206) + R(236, 206, 128, 76, '#E5574A', '#A3271C', 9) + T(300, 253, '熱鐵塊', { c: W, halo: false, s: 25 }) + T(204, 200, '冷水', { halo: false, c: '#1F5E96', s: 25 }) + T(536, 180, '不讓熱', { s: 22, c: K.mut }) + T(536, 208, '跑出去', { s: 22, c: K.mut }) + pre(T(300, 388, '熱往哪裡流？最後呢？', { s: 26 })) + ans(A(232, 244, 180, 244, K.red, 8) + A(368, 244, 420, 244, K.red, 8) + A(300, 202, 300, 160, K.red, 8) + T(300, 388, '從高溫流到低溫，直到一樣溫', { s: 26, c: K.red })));
  const gas = (x, y, w, h, n, v, c) => card(x, y, w, h) + N(n, i => { const m = Math.ceil(Math.sqrt(n * w / h)), rows = Math.ceil(n / m), X = x + 34 + ((i % m) + .5 + ((i * 53) % 17 - 8) / 26) * (w - 68) / m, Y = y + 30 + (Math.floor(i / m) + .5 + ((i * 31) % 13 - 6) / 22) * (h - 60) / rows, a = i * 2.3; return (v ? L(X, Y, X - v * Math.cos(a), Y - v * Math.sin(a), '#A9BBF5', 6) : '') + C(X, Y, 9, c || K.blue); });
  F['heat.2'] = () => svg(gas(60, 90, 340, 240, 14, 0) + therm(470, 110, 190, .6) + pre(T(250, 386, '溫度計其實在量分子的什麼？', { s: 26 })) + ans(gas(60, 90, 340, 240, 14, 26) + T(300, 386, '分子亂跑的平均動能', { s: 27, c: K.red })) + T(230, 64, '放大看氣體', { s: 25 }));
  F['heat.3'] = () => svg(gas(40, 100, 210, 190, 10, 14) + gas(350, 100, 210, 190, 10, 22, K.or) + A(262, 196, 338, 196, K.red, 8) + T(300, 176, '加熱', { c: K.red }) + T(145, 78, '27 °C', { s: 29, c: K.blue }) + T(430, 78, '127 °C', { s: 29, c: K.red }) + pre(T(300, 356, '平均動能變成幾倍？', { s: 27 })) + ans(T(145, 330, '300 K', { s: 28, c: K.blue }) + T(455, 330, '400 K', { s: 28, c: K.red }) + T(300, 390, '看絕對溫度：4/3 倍', { s: 28, c: K.brand })));
  F['heat.4'] = () => svg([['水', 150, '#8CC5F2', '#1F5E96', .3], ['鐵', 420, '#9AA6C6', K.ink, .85]].map(d => R(d[1] - 64, 150, 128, 104, d[2], K.mut, 10, 4) + T(d[1], 212, d[0], { s: 32, halo: false, c: d[3] }) + flame(d[1] - 28, 330, 1) + flame(d[1] + 28, 330, 1) + pre(therm(d[1] + 100, 116, 140, .2)) + ans(therm(d[1] + 100, 116, 140, d[4]))).join('') + T(270, 72, '一樣重，吸收一樣多的熱', { s: 26 }) + pre(T(300, 390, '誰的溫度升得多？', { s: 27 })) + ans(T(300, 390, '鐵升得多，水比較難變熱', { s: 27, c: K.red })));

  F['eff.ex'] = () => svg(P('M20 100H230V250H20Z', null, 0, '#FFB35C') + T(124, 164, '化學能', { halo: false, s: 25 }) + T(124, 198, '5 × 10⁹ J', { halo: false, s: 25 }) + R(230, 78, 130, 194, '#7E88A8', K.mut, 12) + P('M256 78V34h26V78M308 78V50h26V78', K.mut, 4, '#9AA6C6') + T(295, 184, '發電廠', { c: W, halo: false, s: 25 }) + P('M360 100H530V82L584 130L530 178V160H360Z', null, 0, K.yel) + T(456, 124, '電能', { halo: false, s: 24 }) + T(456, 152, '2 × 10⁹ J', { halo: false, s: 23 }) + ans(P('M360 172H420q34 0 34 36V300h22l-50 48l-50 -48h22V250H360Z', null, 0, '#E98A84') + T(496, 262, '廢熱', { a: 'start', c: K.red }) + T(496, 292, '3 × 10⁹ J', { a: 'start', c: K.red })) + pre(T(300, 372, '效率 = ？', { s: 28 })) + ans(T(230, 372, '效率 = 40%', { s: 30, c: K.red })));
  const cup = (x, y, c) => P(`M${x - 50} ${y - 60}h100l-10 96h-80z`, K.mut, 4, c);
  F['eff.0'] = () => svg(cup(150, 210, '#F6A08E') + cup(430, 210, '#A9D2F5') + [130, 150, 170].map(x => P(`M${x} 138q-8 -12 0 -24t0 -22`, '#C43D3D', 4)).join('') + T(150, 290, '熱的', { s: 27, c: K.red }) + T(430, 290, '冷的', { s: 27, c: K.blue }) + L(180, 250, 400, 250, '#8993B0', 0) + pre(q(290, 204, 30) + T(290, 372, '放著不管，熱會往哪邊流？', { s: 26 })) + ans(A(216, 204, 366, 204, K.red, 13) + T(290, 372, '自己只會從熱的流到冷的', { s: 26, c: K.red })));
  F['eff.1'] = () => svg(R(40, 140, 150, 90, '#FFE08A', '#B98300', 12) + T(115, 194, '電能', { halo: false, s: 27 }) + A(196, 185, 256, 185, K.or, 11) + C(320, 176, 50, '#FFF3C4', '#B98300', 5) + R(300, 226, 40, 32, '#9AA6C6', K.mut, 4) + A(382, 160, 446, 130, K.or, 9) + T(520, 134, '有用的光', { s: 25 }) + pre(A(382, 210, 446, 244, K.mut, 9) + q(486, 262, 28) + T(300, 366, '用過以後，剩下的能量去哪了？', { s: 26 })) + ans(A(382, 210, 446, 244, '#C43D3D', 9) + T(516, 262, '散掉的熱', { s: 25, c: K.red }) + T(300, 352, '總量沒有少，', { s: 26 }) + T(300, 390, '只是變成很難再利用的廢熱', { s: 26, c: K.red })));
  F['eff.2'] = () => svg(P('M20 96H190L330 300H580V400H20Z', '#7A9A6B', 4, '#CFE3C4') + P('M40 96H176L160 130H56Z', null, 0, '#6BB2EE') + P('M350 300H566L552 334H364Z', null, 0, '#6BB2EE') + T(110, 78, '上水庫', { s: 23 }) + T(458, 282, '下水庫', { s: 23 }) + A(380, 268, 226, 84, K.brand, 10) + T(330, 134, '離峰：用電抽水上山', { a: 'start', c: K.brand, s: 22 }) + A(170, 158, 292, 336, K.red, 10) + T(150, 300, '尖峰：放水發電', { c: K.red, s: 22, halo: false }) + pre(T(300, 384, '拿回來的電，和用掉的比呢？', { s: 25, halo: false })) + ans(T(300, 384, '拿回來的比較少，有些變成廢熱', { s: 25, halo: false, c: '#8A1F12' })));

  F['nuke.ex'] = () => svg(P('M140 330Q176 220 150 110H290Q264 220 300 330Z', K.mut, 5, '#E2E8FF') + P('M176 92q-16 -26 6 -44M218 86q-16 -26 6 -44M258 92q-16 -26 6 -44', '#9AB4DA', 6) + nucleus(220, 240, 30, 12, 11) + T(220, 368, '核反應爐') + A(310, 200, 392, 200, K.or, 12) + T(480, 176, '每秒放出', { s: 23 }) + T(480, 212, '9 × 10¹³ J', { s: 28, c: K.red }) + pre(T(470, 296, '每秒少了', { s: 24 }) + T(470, 332, '多少質量 ？', { s: 26, c: K.brand })) + ans(T(470, 296, '每秒只少了', { s: 24 }) + T(470, 334, '1 公克', { s: 32, c: K.brand })));
  F['nuke.0'] = () => svg(`<text x="290" y="200" text-anchor="middle" font-size="86" font-weight="800" fill="${K.brand}">E = Δm c²</text>` + [[130, 'E'], [350, 'Δm'], [476, 'c']].map((d, i) => L(d[0], 222, d[0], 262, K.mut, 3) + pre(q(d[0], 288, 24)) + ans(T(i === 0 ? 116 : i === 1 ? 320 : 512, 296, ['放出的能量', '少掉的質量', '光速'][i], { s: 25, c: K.red }))).join('') + T(290, 76, '這三個符號各是什麼？', { s: 26 }) + ans(T(290, 372, '核分裂、核聚變都適用', { s: 24 })) + pre(B('think', 290, 412, 88)));
  const fis = (x, y) => ball(x - 142, y, 11, '', '#9AA6C6', K.mut) + A(x - 124, y, x - 84, y, K.mut, 5) + nucleus(x - 34, y, 42, 20, 11) + A(x + 22, y, x + 66, y, K.red, 6) + nucleus(x + 112, y - 38, 25, 9, 11) + nucleus(x + 112, y + 38, 25, 9, 11) + [[-40, 172], [0, 184], [40, 172]].map(d => C(x + d[1], y + d[0] * .7, 10, '#9AA6C6', W, 2)).join('');
  const fus = (x, y) => nucleus(x - 120, y - 30, 12, 2, 12) + nucleus(x - 120, y + 30, 14, 3, 12) + A(x - 86, y - 24, x - 38, y - 6, K.mut, 5) + A(x - 86, y + 24, x - 38, y + 6, K.mut, 5) + nucleus(x + 6, y, 17, 4, 13) + C(x + 84, y - 20, 11, '#9AA6C6', W, 2) + A(x + 40, y, x + 122, y + 12, K.red, 6);
  F['nuke.1'] = () => svg(T(270, 60, '核電廠裡，鈾原子核分裂', { s: 26 }) + fis(280, 170) + P('M392 240L404 270L434 262L416 286L438 306L406 304L396 332L382 306L350 312L370 288L350 264L380 270Z', null, 0, K.yel) + T(160, 296, '放出很大的能量', { s: 24 }) + pre(T(300, 392, '這些能量是從哪裡來的？', { s: 26, c: K.red })) + ans(T(300, 372, '分裂後的總質量少了一點點，', { s: 25 }) + T(300, 406, '少掉的質量變成能量', { s: 26, c: K.red })));
  F['nuke.2'] = () => svg(card(24, 72, 552, 140) + card(24, 226, 552, 128) + fis(330, 142) + fus(330, 290) + pre(T(96, 134, '一個', { halo: false }) + T(96, 164, '分成兩個', { halo: false, s: 21 }) + T(96, 284, '兩個', { halo: false }) + T(96, 314, '合成一個', { halo: false, s: 21 }) + T(300, 398, '哪個是分裂？哪個是聚變？', { s: 25 })) + ans(T(104, 134, '核分裂', { halo: false, c: K.red, s: 26 }) + T(104, 166, '核電廠', { halo: false, s: 21 }) + T(104, 284, '核聚變', { halo: false, c: K.red, s: 26 }) + T(104, 316, '太陽', { halo: false, s: 21 }) + T(300, 398, '兩種都是質量變少，放出能量', { s: 25, c: K.red })));

  // ---------- 第 6 章 ----------
  const metal = (x, y, w, h, t) => R(x, y, w, h, '#A9B4CF', '#5B6685', 8, 4) + (t ? T(x + w / 2, y + h / 2 + 9, t, { s: 24, halo: false }) : ''), photon = (x1, y1, x2, y2, c, n) => { const l = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI; return `<g transform="translate(${x1} ${y1}) rotate(${a})">${sin(0, l - 24, 0, 10, n || 22, c, 5)}${A(l - 26, 0, l, 0, c, 6)}</g>`; };
  F['photo.ex'] = () => svg(metal(60, 280, 420, 90, '金屬：電子要用掉 2 eV 才能離開') + photon(70, 80, 250, 262, VIO) + T(196, 110, '光子 5 eV', { c: VIO, s: 27, a: 'start' }) + elec(262, 270, 13) + pre(L(280, 256, 420, 150, '#9AB4F5', 5, '4 10') + T(440, 140, '動能最多 ？ eV', { s: 25, c: K.blue })) + at(1, elec(420, 160, 13) + T(440, 218, '跑得出來', { c: K.mut })) + ans(A(282, 256, 404, 170, K.blue, 8) + T(450, 128, '動能 3 eV', { s: 28, c: K.blue })));
  F['photo.0'] = () => svg(L(60, 330, 540, 330, K.mut, 4) + R(110, 100, 110, 230, '#D9C6FF', VIO, 8) + T(165, 224, 'hf', { s: 34, halo: false, c: '#4B1FA8' }) + T(165, 366, '光子的能量') + T(270, 230, '=', { s: 40 }) + R(330, 210, 110, 120, '#C6CEE6', K.mut, 8) + T(385, 282, 'W', { s: 36, halo: false }) + R(330, 100, 110, 106, '#BBD0FF', K.blue, 8) + T(385, 164, 'Eₖ', { s: 34, halo: false, c: K.navy }) + T(456, 162, '電子的動能', { a: 'start', s: 22, c: K.blue }) + pre(q(478, 270, 26)) + ans(T(456, 262, '功函數', { a: 'start', c: K.red, s: 26 }) + T(456, 292, '離開金屬', { a: 'start', s: 21 }) + T(456, 318, '至少要用的', { a: 'start', s: 21 })) + T(270, 58, '一個光子的能量，分成兩份', { s: 25 }));
  F['photo.1'] = () => { const pn = (x, n, t) => metal(x - 110, 290, 220, 58) + N(n, i => photon(x - 104 + i * 24, 104, x - 60 + i * 24, 240, VIO, 20)) + T(x, 386, t, { s: 26 }); return svg(T(270, 60, '顏色一樣，只是光變強', { s: 26 }) + pn(140, 2, '弱光') + pn(440, 5, '強光') + pre(T(290, 220, '電子呢？', { s: 25, c: K.blue })) + ans([200].map(x => elec(x, 282, 12) + A(x + 8, 270, x + 40, 206, K.blue, 6)).join('') + [482, 508, 534].map(x => elec(x, 282, 11) + A(x + 8, 270, x + 40, 206, K.blue, 6)).join('') + T(290, 412, '電子變多，但一樣快', { c: K.red, s: 24 }))); };
  F['photo.2'] = () => { const pn = (x, n, t, t2, c, l) => metal(x - 110, 270, 220, 58) + N(n, i => photon(x - 104 + i * 36, 100, x - 60 + i * 36, 226, c, l)) + T(x, 362, t, { s: 23, c }) + T(x, 392, t2, { s: 22 }); return svg(T(270, 60, '兩種光照同一塊金屬', { s: 26 }) + pn(140, 5, '低於底限頻率', '光很強', '#D43A2B', 40) + pn(440, 2, '高於底限頻率', '光很弱', VIO, 18) + pre(q(300, 230, 24)) + ans(T(292, 236, '沒有電子', { s: 22, c: K.mut }) + elec(480, 262, 12) + A(488, 250, 524, 180, K.blue, 6) + T(540, 168, '有！', { s: 25, c: K.blue }))); };

  F['black.ex'] = () => svg(sky() + star(160, 170, 62, '#EAF1FF') + star(430, 170, 62, '#FF8A5C') + wt(160, 290, '恆星 A', { s: 25 }) + wt(430, 290, '恆星 B', { s: 25 }) + wt(160, 324, '6000 K', { s: 25, c: '#BFE2FF' }) + wt(430, 324, '3000 K', { s: 25, c: '#FFB48F' }) + wt(160, 362, '500 nm 最強', { s: 24 }) + `<g class="pre p1">` + wt(430, 362, '？ nm 最強', { s: 24, c: K.yel }) + '</g>' + at(1, wt(430, 362, '1000 nm 最強', { s: 24, c: K.yel })) + ans(wt(430, 398, '紅外線', { s: 24, c: '#FFB48F' })), true);
  // 用普朗克定律和古典（瑞利－金斯）公式算出來的曲線，波長以峰值為 1；古典的一路在上方，到長波長才靠近
  const planck = l => l ** -5 / (Math.exp(4.965 / l) - 1) / .00703, classic = l => l ** -4 / 4.965 / .00703, curve = (fn, l0) => { let d = ''; for (let l = l0; l <= 5; l += .05) { const v = fn(l); if (v > 1.5) continue; d += (d ? 'L' : 'M') + (80 + l * 95).toFixed(1) + ' ' + (330 - 180 * v).toFixed(1); } return d; };
  F['black.0'] = () => svg(P('M80 40V330H568', K.mut, 4) + T(68, 34, '輻射強度', { a: 'start', s: 22 }) + T(566, 364, '波長 →', { a: 'end', s: 22 }) + T(92, 364, '紫外線', { a: 'start', s: 22, c: VIO }) + P(curve(planck, .2), K.brand, 6) + P(curve(classic, 1), K.red, 5, null, '10 9') + A(279, 66, 272, 40, K.red, 5) + T(302, 98, '古典理論：', { a: 'start', c: K.red, s: 23 }) + T(302, 130, '往短波長衝到無限大', { a: 'start', c: K.red, s: 23 }) + T(100, 132, '實驗量到的', { a: 'start', c: K.brand, s: 23 }) + pre(T(300, 406, '普朗克怎麼解決？', { s: 26 })) + ans(T(300, 406, '能量一份一份給，一份是 E = hf', { s: 26, c: K.red })));
  F['black.1'] = () => svg(sky() + star(60, 60, 44, K.yel) + `<circle cx="330" cy="640" r="330" fill="#4C9BFF"/><circle cx="330" cy="640" r="430" fill="none" stroke="rgba(150,200,255,.35)" stroke-width="60"/>` + wt(330, 370, '地球表面', { s: 25, halo: false }) + wt(330, 222, '大氣（溫室氣體）', { s: 23 }) + A(116, 104, 224, 300, '#FFE39A', 9) + wt(196, 128, '太陽光', { s: 24, c: '#FFE39A', a: 'start' }) + pre(A(440, 316, 474, 254, '#FF9A6B', 8) + wt(520, 180, '地球放出的', { s: 23, c: '#FFB48F' }) + wt(500, 210, '會怎樣？', { s: 23, c: '#FFB48F' })) + ans(A(440, 316, 464, 262, '#FF9A6B', 8) + A(490, 262, 508, 330, '#FF9A6B', 8) + A(478, 212, 512, 130, '#FF9A6B', 5) + wt(470, 80, '紅外線被吸收，', { s: 23, c: '#FFB48F' }) + wt(470, 110, '一部分放回地面', { s: 23, c: '#FFB48F' })), true);

  const gun = (x, y) => R(x - 40, y - 24, 76, 48, '#7E88A8', K.mut, 10) + R(x + 36, y - 9, 16, 18, '#5B6685', null, 3), bands = (x, gap, y0, n) => N(n, i => { const k = i - (n - 1) / 2; return R(x, y0 + k * gap - gap * .24, 50, gap * .48, '#7FE3B8', null, 4); });
  F['matter.ex'] = () => { const pn = (y, t, g2, s) => gun(70, y) + T(70, y + 54, t, { s: 22, c: K.red }) + A(128, y, 196, y, K.blue, g2) + R(232, y - 74, 11, 52, K.ink, null, 2) + R(232, y - 12, 11, 24, K.ink, null, 2) + R(232, y + 22, 11, 52, K.ink, null, 2) + R(400, y - 78, 62, 156, '#12152A', null, 6) + s; return svg(pn(120, '電壓小', 5, bands(406, 32, 120, 5)) + pn(306, '電壓變大', 10, pre(q(431, 306, 28)) + ans(bands(406, 20, 306, 7))) + T(530, 126, '原來的', { s: 23 }) + pre(T(530, 300, '間距', { s: 23 }) + T(530, 330, '怎麼變？', { s: 23 })) + ans(T(530, 314, '變窄', { s: 27, c: K.red })) + at(1, T(300, 296, '更快', { c: K.blue, s: 22 })) + at(2, T(320, 356, '波長變短', { c: K.brand, s: 22 }))); };
  F['matter.0'] = () => svg(T(270, 62, '這些會動的東西，也有波嗎？', { s: 26 }) + elec(90, 140, 14) + A(112, 140, 190, 140, K.blue, 7) + T(90, 184, '電子') + C(90, 268, 28, W, '#C43D3D', 4) + P('M74 248q14 20 0 40M106 248q-14 20 0 40', '#C43D3D', 3) + A(126, 268, 204, 268, K.red, 7) + T(90, 330, '棒球') + pre(q(330, 140, 26) + q(330, 268, 26) + B('think', 480, 320, 130)) + ans(sin(230, 520, 140, 26, 58, K.blue, 5) + L(230, 268, 520, 268, K.red, 5) + T(375, 300, '波長太短，看不出來', { s: 23 }) + T(300, 392, '都有！越重、越快，波長越短', { s: 27, c: K.red })));
  F['matter.1'] = () => svg(C(110, 160, 44, W, '#C43D3D', 5) + P('M86 128q22 32 0 64M134 128q-22 32 0 64', '#C43D3D', 4) + A(168, 160, 270, 160, K.red, 9) + R(300, 70, 14, 70, K.ink, null, 2) + R(300, 180, 14, 70, K.ink, null, 2) + R(470, 60, 70, 200, '#12152A', null, 6) + pre(q(505, 160, 28) + T(300, 340, '丟棒球，為什麼看不到條紋？', { s: 26 })) + ans(R(480, 132, 50, 56, '#7FE3B8', null, 8) + T(300, 330, '棒球太重，波長短到量不出來', { s: 26, c: K.red }) + T(300, 372, '不是沒有波，是看不到', { s: 25 })));
  const hits = (n, st) => N(n, i => { const b = [0, 1, -1, 0, 2, -2, 1, -1][i % 8], y = st ? 190 + b * 52 + ((i * 53) % 21 - 10) * 1.1 : [186, 96, 244, 142, 290, 200, 78, 236, 134][i]; return C(st ? 462 + (i * 37) % 86 : [480, 528, 541, 470, 502, 545, 476, 489, 517][i], y, 3.400, '#7FE3B8'); });
  F['matter.2'] = () => svg(gun(70, 190) + elec(170, 190, 9) + A(184, 190, 232, 190, K.blue, 5) + T(120, 140, '一顆一顆射', { s: 24, c: K.blue }) + R(270, 60, 13, 96, K.ink, null, 2) + R(270, 176, 13, 28, K.ink, null, 2) + R(270, 224, 13, 96, K.ink, null, 2) + R(450, 56, 110, 270, '#12152A', null, 8) + pre(hits(9, false) + T(300, 384, '射了很多很多顆以後，會變怎樣？', { s: 25 })) + ans(hits(260, true) + T(300, 384, '慢慢排出條紋：電子也有波動性', { s: 25, c: K.red })));

  const lv = (y, t, x0, x1) => L(x0, y, x1, y, K.ink, 5) + T(x0 - 10, y + 8, t, { a: 'end', s: 23 });
  F['spectrum.ex'] = () => svg(lv(110, '−1.5 eV', 150, 350) + lv(300, '−3.98 eV', 150, 350) + elec(250, 104, 14) + A(250, 124, 250, 288, K.or, 8) + pre(sin(370, 520, 206, 15, 38, K.mut, 5) + T(450, 168, '光子 ？ nm', { s: 26 })) + at(1, T(268, 214, '差 2.48', { a: 'start', c: K.red, s: 22 })) + ans(sin(370, 520, 206, 15, 38, '#12936B', 6) + T(450, 168, '500 nm', { s: 28, c: '#12805C' }) + T(450, 256, '可見光（綠色）', { s: 24, c: '#12805C' })) + T(250, 366, '電子跳下來，放出一個光子', { s: 24 }));
  F['spectrum.0'] = () => svg(T(270, 60, '電子的能量是哪一種？', { s: 27 }) + ans(R(312, 82, 266, 282, '#FFF3CF', K.yel, 18, 6)) + P('M50 330L250 130V330Z', K.mut, 4, '#DCE4FF') + elec(160, 206, 13) + T(150, 356, '斜坡：什麼都可以', { s: 22 }) + [310, 214, 160, 128].map(y => L(350, y, 540, y, K.ink, 6)).join('') + elec(445, 204, 13) + T(445, 350, '樓層：只能在特定高度', { s: 22 }) + ans(T(300, 404, '能階是一層一層的，間隔不相等', { s: 25, c: K.red })));
  const bar = (y, t, a) => R(110, y, 460, 62, '#12152A', null, 8) + a.map(d => L(110 + (d[0] - 390) / 320 * 460, y + 4, 110 + (d[0] - 390) / 320 * 460, y + 58, d[1], 6)).join('') + T(96, y + 40, t, { a: 'end', s: 27 });
  F['spectrum.1'] = () => svg(T(270, 66, '不同元素發出的光', { s: 26 }) + bar(96, '氫', [[410, '#7B4BFF'], [434, '#5B6BFF'], [486, '#2FC6E8'], [656, '#FF4A3D']]) + bar(180, '鈉', [[589, '#FFC93D']]) + pre(T(300, 312, '為什麼是一條一條的線？', { s: 26 }) + T(300, 352, '為什麼每種元素都不一樣？', { s: 26 })) + ans([[180, [390, 342, 322, 312]], [430, [390, 330]]].map((d, i) => d[1].map(y => L(d[0] - 60, y, d[0] + 60, y, K.ink, 5)).join('') + A(d[0], d[1][1] + 3, d[0], 385, K.or, 6)).join('') + T(180, 290, '氫的能階', { s: 22 }) + T(430, 290, '鈉的能階', { s: 22 }) + T(304, 366, '不一樣', { s: 23, c: K.red })));
  F['spectrum.2'] = () => { const pn = (x, t, len, c) => L(x - 90, 120, x + 90, 120, K.ink, 5) + L(x - 90, 300, x + 90, 300, K.ink, 5) + elec(x + 40, 294, 14) + A(x - 40, 300, x - 40, 300 - len, c, 14) + T(x, 340, t, { s: 23 }); return svg(T(270, 60, '哪個光子會被吸收？', { s: 27 }) + pn(150, '能量剛好等於差距', 180, '#12936B') + pn(440, '能量不夠', 120, '#D43A2B') + pre(q(190, 214, 24) + q(480, 214, 24)) + ans(A(190, 278, 190, 134, K.blue, 7) + T(150, 386, '吸收，跳上去', { c: '#12805C', s: 26 }) + T(440, 386, '穿過去，不吸收', { c: K.red, s: 26 }))); };
})();
;
/* ../wave-lab/js/lesson.js */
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
/* ../wave-lab/js/vault.js */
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
/* ../wave-lab/js/cert.js */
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
/* ../wave-lab/js/app.js */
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
