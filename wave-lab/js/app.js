/*
 * app.js：首頁、學習成果、使用說明與換頁。網址用 #home、#level-rope、#free-rope、#vault、#results。
 */
(function () {
  const { $, $$, esc, tex, icon, store, C } = WL, main = $('#main'); let leave = null;

  // ---------- 首頁：一條真的可以抓起來甩的繩子 ----------
  function heroRope(cv) {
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
      WL.drawBobo(g, sp > 60 ? 'wow' : Math.abs(y[b]) > 14 ? 'joy' : 'happy', X(b), m + y[b] - 3, s, sl * .8);
    };
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); ob.disconnect(); };
  }

  function home(root) {
    const Ls = WL.lessons, done = Ls.filter(L => WL.stars(L).every(Boolean)).length, nx = Ls.find(L => !WL.stars(L).every(Boolean)), begun = Object.keys(store.get().levels).some(k => store.get().levels[k].predict != null), O = WL.ORIGIN;
    root.innerHTML = `<section class="hero wrap"><div class="ht"><div><h1 tabindex="-1">動手玩，看懂波與光${WL.spark}</h1><p>六個實驗台，一次只弄懂一件事。先猜，再動手，最後解開實驗室的密碼。</p></div>
        <div class="cta"><a class="btn big" href="#${nx ? 'level-' + nx.id : 'vault'}">${begun ? (nx ? '繼續：' + esc(nx.title) : '挑戰密碼鎖') : '從第 1 關開始'}${icon('next')}</a><a class="btn soft big" href="#free-rope">直接玩實驗</a></div></div>
        <div class="rope sheet"><canvas role="img" aria-label="一條可以用滑鼠或手指抓起來甩的繩子，波波站在上面"></canvas><div class="grab" aria-hidden="true"><svg viewBox="0 0 120 70"><path d="M104 8C70 2 34 14 22 50M10 38l11 14 14-10"/></svg><span>抓住繩子，甩一下！</span></div></div></section>
      <section class="wrap route"><div class="sec"><h2>學習路線</h2><p>完成 ${done} / 6 關。可以照順序，也可以挑想知道的問題先玩。</p></div>
        <div class="cards">${Ls.map((L, i) => `<a class="lcard" href="#level-${L.id}"><div class="pic">${WL.art[L.id]}</div><div class="tx-b"><p><b>${i + 1}</b>${esc(L.chapter)}</p><h3>${WL.clause(L.question)}</h3>${WL.starRow(WL.stars(L))}</div></a>`).join('')}</div></section>
      <section class="wrap"><a class="vbanner" href="#vault"><div><h2>${store.get().vault.solved ? '密碼已解開' : '最後任務：實驗室停電了'}</h2><p>房間裡六樣東西，每樣藏著一位數字。用六關的規律算出來，把門打開。</p><span class="btn light">${store.get().vault.solved ? '再看一次' : '進入房間'}${icon('next')}</span></div>${WL.room()}</a></section>
      <section class="wrap origin"><div class="sec"><h2>原本的教材都還在</h2><p>這裡是新版的試作，原網站完全沒有更動。想讀完整說明、例題和歷屆試題，從這裡過去。</p></div>
        <div class="links">${[['wave-optics/', '波動與光學・學習筆記', '選修Ⅲ 完整教材與全部實驗'], ['practice/', '線上練習', '登入帳號、錯題本與能力估計'], ['gsat/', '必修・學測複習', '高一必修 1 到 6 章'], ['physics-i/', '力學一', '選修Ⅰ 測量、運動與重力'], ['electromag/', '電磁學', '選修Ⅳ 靜電、磁場與感應'], ['physics-v/', '近代物理', '選修Ⅴ 電路與量子現象']].map(l => `<a href="${O + l[0]}" ${WL.PREVIEW ? 'target="_blank" rel="noopener"' : ''}><b>${l[1]}</b><span>${l[2]}</span></a>`).join('')}</div></section>`;
    return heroRope($('.rope canvas', root));
  }

  function results(root) {
    const d = store.get(), Ls = WL.lessons, all = Ls.map(L => WL.stars(L)), n = all.flat().filter(Boolean).length, q = Object.values(d.quiz), first = q.filter(x => x.first).length;
    const redo = Ls.flatMap(L => WL.questionsOf(L).filter(x => d.quiz[x.key] && !d.quiz[x.key].first).map(x => ({ L, x, ok: d.quiz[x.key].ok })));
    const guess = Ls.filter(L => store.level(L.id).predict != null);
    root.innerHTML = `<div class="wrap res"><header class="lv-head"><div><h1 tabindex="-1">我的成果${WL.spark}</h1><p>紀錄只存在這台裝置的瀏覽器，不含姓名，也不會自動上傳。</p></div><div class="cta"><button type="button" class="btn soft" id="copy">${icon('copy')}複製成果文字</button></div></header>
      <div class="sum"><div class="ring">${WL.bobo(n >= 18 ? 'joy' : n ? 'happy' : 'think')}<div><b>${n}<small> / 18 顆星</small></b><p>${n >= 18 ? '全部拿到了！' : n ? '每一顆都是自己動手換來的。' : '還沒開始，先挑一關玩玩看。'}</p></div></div>
        <dl><div><dt>題庫題一次答對</dt><dd>${first}<small> / ${q.length} 題</small></dd></div><div><dt>實驗結果和直覺相同</dt><dd>${guess.filter(L => store.level(L.id).predict === L.predict.truth).length}<small> / ${guess.length} 關</small></dd></div><div><dt>密碼任務</dt><dd>${d.vault.solved ? `${d.vault.tries}<small> 次解開</small>` : '<small>還沒解開</small>'}</dd></div></dl></div>
      <div class="rows">${Ls.map((L, i) => `<a href="#level-${L.id}"><i>${i + 1}</i><span><b>${esc(L.title)}</b><small>${['一步步學', '實驗台挑戰', '題庫題'].filter((_, k) => !all[i][k]).map((t, k) => (k ? '、' : '還差：') + t).join('') || '全部完成'}</small></span>${WL.starRow(all[i])}</a>`).join('')}</div>
      ${redo.length ? `<h2>值得再想一次的題目</h2><div class="redo">${redo.map(r => `<a href="#level-${r.L.id}"><span>${tex(r.x.q.q.length > 60 ? r.x.q.q.slice(0, r.x.q.q.lastIndexOf('$', 60) > 0 && (r.x.q.q.slice(0, 60).split('$').length % 2 === 0) ? r.x.q.q.lastIndexOf('$', 60) : 60) + '…' : r.x.q.q)}</span><em>${r.ok ? '後來答對了' : '還沒答對'}・${esc(r.L.title)}</em></a>`).join('')}</div>` : ''}
      <div class="wipe"><button type="button" class="link" id="wipe">清除這台裝置的學習紀錄</button></div></div>`;
    $('#copy').onclick = async () => {
      const t = `【波光實驗室 學習成果】${n} / 18 顆星\n` + Ls.map((L, i) => `${i + 1}. ${L.title}　${'★'.repeat(all[i].filter(Boolean).length)}${'☆'.repeat(3 - all[i].filter(Boolean).length)}`).join('\n') + `\n題庫題一次答對：${first} / ${q.length}\n密碼任務：${d.vault.solved ? `已解開（試了 ${d.vault.tries} 次）` : '未完成'}`;
      try { await navigator.clipboard.writeText(t); WL.toast('已複製，可以貼到 Google Classroom'); }
      catch (e) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} a.remove(); WL.toast(ok ? '已複製，可以貼到 Google Classroom' : '這個瀏覽器不允許複製，請改用截圖'); }
    };
    const w = $('#wipe'); w.onclick = () => { if (w.dataset.sure) { store.reset(); render(); WL.toast('已清除'); } else { w.dataset.sure = 1; w.textContent = '確定清除？再按一次就會全部刪掉'; setTimeout(() => { if (w.isConnected) { delete w.dataset.sure; w.textContent = '清除這台裝置的學習紀錄'; } }, 5000); } };
  }

  // ---------- 換頁 ----------
  function render() {
    if (leave) { leave(); leave = null; } WL.stopStage(); $$('.confetti').forEach(c => c.remove());
    const h = location.hash.slice(1) || 'home', [page, id] = h.split('-'), tab = { level: 'home', home: 'home', free: 'free', vault: 'vault', results: 'results' }[page] || 'home';
    $$('.tabs a').forEach(a => { a.dataset.p === tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    const L = WL.lessons.find(x => x.id === id);
    if (page === 'level' && L) leave = WL.viewLevel(main, id); else if (page === 'free') WL.viewFree(main, id); else if (page === 'vault') leave = WL.viewVault(main); else if (page === 'results') results(main); else leave = home(main);
    document.title = (L ? L.title + '｜' : '') + '波光實驗室'; scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { render(); const t = $('h1', main); if (t) t.focus({ preventScroll: true }); });

  // ---------- 頁首：說明、投影模式、登入狀態 ----------
  const dlg = $('#guide'); $('#open-guide').onclick = () => dlg.showModal(); $('#close-guide').onclick = () => dlg.close(); dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
  $$('#guide [data-g]').forEach(b => { b.onclick = () => { $$('#guide [data-g]').forEach(x => x.setAttribute('aria-selected', x === b)); $$('#guide [data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.g; }); }; });
  const big = $('#big'), setBig = v => { document.documentElement.classList.toggle('big', v); big.setAttribute('aria-pressed', v); };
  big.onclick = () => { const d = store.get(); d.big = !d.big; store.save(); setBig(d.big); WL.toast(d.big ? '投影模式：字體放大' : '回到一般大小'); }; setBig(!!store.get().big);
  const user = () => { const a = $('#user'), u = window.PhyAPI && PhyAPI.user(); if (WL.PREVIEW || !window.PhyAPI || !PhyAPI.ready()) { a.hidden = true; return; } a.hidden = false; a.querySelector('span').textContent = u ? u.nick : '登入'; a.title = u ? '題庫題作答會記錄到線上練習' : '登入後，題庫題作答會記錄到線上練習'; a.href = WL.ORIGIN + 'practice/' + (u ? '' : '?back=' + encodeURIComponent(location.pathname)); };
  if (window.PhyAPI) PhyAPI.onChange(user); user();
  $$('[data-bobo]').forEach(n => { n.innerHTML = WL.bobo(n.dataset.bobo); }); $$('[data-ic]').forEach(n => { n.outerHTML = icon(n.dataset.ic); });
  render(); if (document.fonts && document.fonts.load) document.fonts.load(`700 16px "WL Sans"`, '波').catch(() => {});
})();
