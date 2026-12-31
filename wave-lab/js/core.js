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
