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
