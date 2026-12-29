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
    root.innerHTML = `<div class="wrap level">
      <header class="lv-head"><div><a class="crumb" href="#home${WL.viewLake ? '-' + id : ''}">${icon('back')}${WL.viewLake ? '回山中湖' : '學習路線'}</a><h1 tabindex="-1">${WL.clause(L.question)}${WL.spark}</h1><p>${L.tier ? '<b class="tier">普通版</b>' : ''}第 ${no} 關・${esc(L.title)}。目標：${esc(L.goal)}</p></div>
        <ol class="steps">${ST.map((s, i) => `<li><button type="button" data-s="${i}">${icon(s[1])}<span>${s[0]}</span></button></li>`).join('')}</ol></header>
      <section class="bench"><div class="coach" hidden></div><div class="stage"></div><aside class="panel"><div class="pb"></div><div class="pf"></div></aside></section><p class="foot-note"></p></div>`;
    const co = $('.coach', root), bench = $('.bench', root), size = () => bench.style.setProperty('--ch', (co.hidden ? 0 : co.offsetHeight + 16) + 'px'), ro = new ResizeObserver(size); ro.observe(co);
    /** 水宮鳥老師：固定在實驗台正上方說明這一步；不需要時收起來 */
    const coach = (mood, html, title, side) => { co.hidden = !mood; co.innerHTML = mood ? `${WL.bird(mood)}<div class="bub">${title ? `<h2 class="st-t">${title}</h2>` : ''}<p>${html}</p></div>${side ? `<div class="cp">${side}</div>` : ''}` : ''; size(); };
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
      if (innerWidth < 900) { const y = $('.bench', root).getBoundingClientRect().top + scrollY - 68; if (scrollY > y) scrollTo({ top: y }); }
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
      coach('think', esc(L.predict.story)); pb.innerHTML = `${askq(esc(L.predict.q), '換你猜')}<div class="opts">${L.predict.opts.map((o, i) => `<button type="button" class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><p class="note" aria-live="polite"></p>`;
      const paint = () => { const g = save().predict; $$('.opt', pb).forEach((b, i) => b.setAttribute('aria-pressed', g === i)); $('.note', pb).textContent = g == null ? '猜錯沒關係，後面會一步一步找到答案。' : '記下來了。學到那一步時，我們再拿出來看。'; foot('一步步找答案', g != null, () => go(1)); };
      $$('.opt', pb).forEach((b, i) => { b.onclick = () => { WL.store.set(id, { predict: i }); paint(); }; }); paint();
    }

    /** 每一步開始時，把實驗台整個帶進畫面 */
    const toBench = () => { if (!document.fullscreenElement && !$('.fake-full')) scrollTo({ top: $('.bench', root).getBoundingClientRect().top + scrollY - (innerWidth >= 900 ? 88 : 68) }); };
    const mark = () => $$('.steps button', root).forEach((b, i) => b.classList.toggle('done', doneOf()[i]));
    const boardOf = lines => `<div class="board" aria-live="polite">${lines.map(x => `<p>${tex(x)}</p>`).join('')}</div>`;
    const praise = t => `<div class="good">${WL.bird('joy')}<p>${tex(t)}</p></div>`;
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
      coach('teach', tex(st.say), esc(st.t), `<div class="st-top"><b>${esc(sec)}</b><span>第 ${at + 1} 步，共 ${total} 步</span></div><div class="track">${T.map((x, i) => `<button type="button" class="${i < save().learn ? 'ok' : ''} ${i === at ? 'on' : ''} ${x.sec && i ? 'gap' : ''}" aria-label="第 ${i + 1} 步：${esc(x.t)}"></button>`).join('')}</div>${WL.helpRow ? `<div class="cpb">${WL.helpRow(id, at + 1)}</div>` : ''}`); if (WL.helpBind) WL.helpBind(co, id, at + 1);
      pb.innerHTML = `${st.tab ? `<div class="tab">${tableOf(recOf(st.tab), recOf(st.tab).rows.map((r, i) => (tabs[st.tab] || [])[i] || r.def))}</div>` : ''}<div class="act"></div><div class="ctls"></div><div class="act2"></div><div class="fb" aria-live="polite"></div>`;
      const act = $('.act', pb), act2 = $('.act2', pb), fb = $('.fb', pb);
      if (st.ctl && st.ctl.length) WL.controls($('.ctls', pb), S, st.ctl, true); else { S.inputs = []; $('.ctls', pb).remove(); } S.changed(); S.was(st.was);
      $$('.track button', co).forEach((n, i) => { n.onclick = () => learn(i); });
      // 這一步要操作的控制項發亮，學生碰過就停
      const ctls = $('.ctls', pb), glow = v => ctls && ctls.classList.toggle('go', v); if (ctls && (st.do || st.rec || st.wait)) { glow(true); ctls.addEventListener('pointerdown', () => glow(false), { once: true }); ctls.addEventListener('input', () => glow(false), { once: true }); }
      const bar = () => {
        foot(!(ok || was) ? (st.do || st.rec || st.wait ? '先完成上面的任務' : '先回答上面的問題') : at + 1 < total ? '懂了，下一步' : '看我學到的', ok || was, () => learn(at + 1, ok));
        const more = node(`<div class="mini">${at ? '<button type="button" class="link" data-b>上一步</button>' : ''}<button type="button" class="link" data-r>這一步重來</button>${ok || was ? '' : '<button type="button" class="link" data-k>先跳過</button>'}</div>`); pf.appendChild(more);
        if (at) $('[data-b]', more).onclick = () => learn(at - 1); $('[data-r]', more).onclick = () => learn(at); const k = $('[data-k]', more); if (k) k.onclick = () => learn(at + 1);
      };
      const done = () => {
        if (ok) return; ok = true; glow(false); if (save().learn < at + 1) WL.store.set(id, { learn: at + 1 }); if (st.after) lab.see.push(...st.after); if (st.run) st.run(lab, S); S.changed(); mark();
        fb.innerHTML = praise(st.got) + (st.cmp ? compare() : ''); $$('.track button', co)[at].classList.add('ok'); bar(); setTimeout(() => fb.isConnected && reveal(fb), 60);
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
      coach('joy', '這些都是你一步一步找出來的。', '我的筆記'); pb.innerHTML = `${WL.teach[id].sheet ? `<a class="btn soft wide shb" href="#know-${WL.teach[id].sheet}">${icon('book')}打開${esc(WL.COURSE.sheets[WL.teach[id].sheet].title)}</a>` : ''}<ol class="notes">${T.map((x, i) => x.note ? `<li><button type="button" data-n="${i}">${tex(x.note)}</button></li>` : '').join('')}</ol><p class="note">想不起來的，點一下就會回到那一步。</p>`;
      $$('[data-n]', pb).forEach(n => { n.onclick = () => learn(+n.dataset.n); }); L.tier ? foot('回山中湖，看接著學什麼', true, () => { location.hash = 'home-' + id; }) : foot('帶我解一題', true, () => go(2));
    }

    // ③ 帶你解題：原教材的例題，一行一行帶著做
    function example() {
      needLab(); const E = WL.teach[id].ex, X = WL.exampleOf(E); if (!X) return go(3);
      S.inputs = []; S.preset(E.set || {}); S.lab.see = E.see || []; S.pause(false); S.slow(false); S.changed(); fig('ex'); toBench();
      coach('teach', '先讀題目，再跟著我一行一行做。', esc(X.title)); pb.innerHTML = `<div class="given"><b>題目</b><p>${tex(X.given)}</p></div><div class="act"></div><div class="fb" aria-live="polite"></div>`;
      foot('一行一行做完', false, () => go(3), true);
      derive($('.act', pb), E.lines, () => { WL.store.set(id, { ex: true }); mark(); S.lab.see = E.after || E.see || []; S.changed(); WL.figDone(); $('.fb', pb).innerHTML = `<div class="good">${WL.bird('joy')}<p><b>完成！</b><br>${tex(X.result)}</p></div>`; foot('換我自己來', true, () => go(3)); setTimeout(() => reveal($('.fb', pb)), 60); }, WL.figStep);
    }

    // ④ 挑戰：先在實驗台做到，再回答題庫題
    function challenge() {
      needLab(); const lab = S.lab, op = L.op, Q = WL.questionsOf(L);
      const doOp = () => {
        clean(); S.base = Object.assign({}, lab.p, op.setup); if (op.targets) lab.targets = op.targets; if (op.clear) op.clear(lab); S.reset();
        coach('happy', '換你自己來，用剛才學到的做到它。'); pb.innerHTML = `${task(esc(op.text), '挑戰')}<p class="prog" aria-live="polite"></p><div class="ctls"></div><details class="hint"><summary>${icon('bulb')}給我提示</summary><p>${esc(op.hint)}</p></details><div class="fb" aria-live="polite"></div>`;
        WL.controls($('.ctls', pb), S, op.controls); foot('達成後繼續', false, () => ask(0), true); setTimeout(toBench, 0);
        let held = 0, done = false;
        off.push(S.onTick(l => {
          if (done) return; if (op.prog) { const t = op.prog(l); if ($('.prog', pb).textContent !== t) $('.prog', pb).textContent = t; }
          held = op.test(l) ? held + 1 : 0; if (held < 4) return;
          done = true; $('.task', pb).classList.add('ok'); WL.store.set(id, { op: true }); WL.confetti(); mark(); $('.fb', pb).innerHTML = `<div class="good">${WL.bird('joy')}<p>${esc(op.done)}</p></div>`; foot('換你回答問題', true, () => ask(0));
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
    const s = save(); if (at > 0 && at <= T.length) { go(1); learn(at - 1); } else go(s.predict == null ? 0 : s.learn < T.length && !(s.had && s.ex) ? 1 : !s.ex ? 2 : 3);
    if (step > 0) requestAnimationFrame(toBench);                    // 接著上次的進度時，直接看到老師的指示
    return () => { ro.disconnect(); clean(); };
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
    root.innerHTML = `<div class="wrap level"><header class="lv-head"><div><h1 tabindex="-1">自由實驗${WL.spark}</h1><p>${esc(L.question)}直接拖、直接調，自己找答案。</p></div></header>
      ${CH ? `<nav class="chnav" aria-label="章節">${CH.map((c, k) => { const f = WL.lessons.find(x => x.ch === k + 1); return `<a href="#free-${f.id}" ${L.ch === k + 1 ? 'aria-current="true"' : ''}>第 ${k + 1} 章</a>`; }).join('')}</nav>` : ''}<nav class="picker" aria-label="選擇實驗台">${WL.lessons.filter(x => !CH || x.ch === L.ch).map(x => `<a href="#free-${x.id}" ${x.id === (L.base || L.id) ? 'aria-current="page"' : ''}>${esc(x.title)}</a>`).join('')}</nav>
      <section class="bench"><div class="stage"></div><aside class="panel"><div class="pb"><div class="ctls"></div><details class="hint"><summary>${icon('bulb')}可以試什麼？</summary><ul>${(L.tries || ['換一個實驗台', '每個滑桿都拉拉看']).map(t => `<li>${esc(t)}</li>`).join('')}</ul></details></div>
      <div class="pf flat"><a class="btn next" href="#level-${L.id}">照步驟學這一關${icon('next')}</a></div></aside></section><p class="foot-note"></p></div>`;
    const on = $('.picker [aria-current]', root); on.parentElement.scrollLeft = on.offsetLeft - 40;
    const lab = WL.labs[L.lab](), S = WL.Stage($('.stage', root), lab); $('.foot-note', root).innerHTML = icon('info') + `<span>${esc(lab.note)}</span>`; WL.controls($('.ctls', root), S);
  };
})();
