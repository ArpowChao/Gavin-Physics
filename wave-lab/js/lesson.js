/*
 * lesson.js：關卡畫面（猜 → 玩 → 找規律 → 挑戰）與「自由實驗」畫面。
 */
(function () {
  const { $, $$, esc, tex, icon, node } = WL;
  const STEPS = [['猜猜看', 'bulb'], ['動手玩', 'flask'], ['找規律', 'book'], ['挑戰', 'star']];
  const say = (mood, html) => `<div class="say">${WL.bobo(mood)}<p>${html}</p></div>`;
  WL.starRow = st => `<span class="stars" role="img" aria-label="${st.filter(Boolean).length} 顆星，共 3 顆">${st.map(s => `<svg viewBox="0 0 24 24" class="${s ? 'on' : ''}">${WL.ICONS.star}</svg>`).join('')}</span>`;

  WL.viewLevel = (root, id) => {
    const L = WL.lessons.find(x => x.id === id), no = WL.lessons.indexOf(L) + 1, save = () => WL.store.level(id);
    let step = 0, S = null, off = [];
    root.innerHTML = `<div class="wrap level">
      <header class="lv-head"><div><a class="crumb" href="#home">${icon('back')}學習路線</a><h1 tabindex="-1">${WL.clause(L.question)}${WL.spark}</h1><p>第 ${no} 關・${esc(L.title)}。目標：${esc(L.goal)}</p></div>
        <ol class="steps">${STEPS.map((s, i) => `<li><button type="button" data-s="${i}">${icon(s[1])}<span>${s[0]}</span></button></li>`).join('')}</ol></header>
      <section class="bench"><div class="stage"></div><aside class="panel"><div class="pb"></div><div class="pf"></div></aside></section><p class="foot-note"></p></div>`;
    const stage = $('.stage', root), pb = $('.pb', root), pf = $('.pf', root);
    const clean = () => { off.forEach(f => f()); off = []; };
    const needLab = () => { if (S) return; const l = WL.labs[L.lab](); $('.foot-note', root).innerHTML = icon('info') + `<span>${esc(l.note)}</span>`; stage.classList.remove('scene'); S = WL.Stage(stage, l); S.base = Object.assign({}, S.lab.p, L.predict.setup); S.reset(); };
    const foot = (label, ok, fn, skip) => {
      pf.innerHTML = `<button type="button" class="btn next" ${ok ? '' : 'disabled'}>${label}${icon('next')}</button>${!ok && skip ? '<button type="button" class="link">先看下一步</button>' : ''}`;
      $('.next', pf).onclick = fn; const k = $('.link', pf); if (k) k.onclick = fn;
    };
    const go = n => {
      clean(); step = n; $$('.steps button', root).forEach((b, i) => { b.setAttribute('aria-current', i === n ? 'step' : 'false'); b.classList.toggle('done', [save().predict != null, WL.stars(L)[0], save().concept >= 3, save().op && save().quiz][i]); });
      if (S) { S.lab.targets = null; S.inputs = []; }
      [guess, play, rule, challenge][n](); pb.scrollTop = 0;
      if (innerWidth < 900) { const y = $('.bench', root).getBoundingClientRect().top + scrollY - 70; if (scrollY > y) scrollTo({ top: y }); }
    };
    const compare = () => {
      const g = save().predict; if (g == null) return '';
      const ok = g === L.predict.truth;
      return `<div class="compare"><p><span>你猜</span>${esc(L.predict.opts[g])}</p><p><span>結果</span>${esc(L.predict.reveal)}</p><small>${ok ? '和你想的一樣！' : '和直覺不一樣，這正是動手試的價值。'}</small></div>`;
    };

    // ① 猜猜看：沒有對錯，先記下想法
    function guess() {
      if (S) { S.destroy(); S = null; } $('.foot-note', root).innerHTML = '';
      stage.classList.add('scene'); stage.innerHTML = `${WL.art[L.id]}<p>先猜，再動手</p>`;
      pb.innerHTML = say('think', esc(L.predict.story)) + `<h2>${esc(L.predict.q)}</h2><div class="opts">${L.predict.opts.map((o, i) => `<button type="button" class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div><p class="note" aria-live="polite"></p>`;
      const paint = () => { const g = save().predict; $$('.opt', pb).forEach((b, i) => b.setAttribute('aria-pressed', g === i)); $('.note', pb).textContent = g == null ? '猜錯沒關係，等一下由實驗來回答。' : '記下來了，去實驗台看看是不是這樣。'; foot('開始動手', g != null, () => go(1)); };
      $$('.opt', pb).forEach((b, i) => { b.onclick = () => { WL.store.set(id, { predict: i }); paint(); }; }); paint();
    }

    // ② 動手玩：任務清單即時打勾
    function play() {
      needLab(); const lab = S.lab;
      pb.innerHTML = `<h2>${L.missions.length} 個小任務</h2><ol class="todo">${L.missions.map(m => `<li data-m="${m.id}"><i>${icon('check')}</i><div><b>${esc(m.text)}</b><small>${esc(m.tip)}</small></div></li>`).join('')}</ol><div class="cmp" aria-live="polite"></div><div class="ctls"></div>`;
      WL.controls($('.ctls', pb), S);
      const paint = () => {
        const d = save().missions; let cur = false, left = 0;
        L.missions.forEach(m => { const li = $(`[data-m=${m.id}]`, pb), ok = !!d[m.id]; li.classList.toggle('ok', ok); li.classList.toggle('cur', !ok && !cur); if (!ok) { cur = true; left++; } });
        if (d[L.predict.after || L.missions[0].id] && !$('.compare', pb)) $('.cmp', pb).innerHTML = compare();
        foot(left ? `還差 ${left} 個任務` : '找出規律', !left, () => go(2), true);
      };
      paint();
      off.push(S.onTick(() => {
        const d = save().missions; let hit = null;
        for (const m of L.missions) if (!d[m.id]) { if (m.test(lab)) { d[m.id] = 1; hit = m; } }
        if (hit) { WL.store.save(); paint(); WL.toast('任務完成！'); if (L.missions.every(m => d[m.id])) { WL.confetti(); mark(); } }
      }));
    }
    const mark = () => $$('.steps button', root).forEach((b, i) => b.classList.toggle('done', [save().predict != null, WL.stars(L)[0], save().concept >= 3, save().op && save().quiz][i]));

    // ③ 找規律：先從結果歸納，選對才出現公式；一次一張
    function rule() {
      needLab(); let k = 0; const reached = save().concept; pb.innerHTML = '<h2>把看到的說成規律</h2><div class="rules"></div><details class="more"><summary>調整實驗台</summary><div class="ctls"></div></details>';
      WL.controls($('.ctls', pb), S); const box = $('.rules', pb), lives = [];
      off.push(S.onTick(l => lives.forEach(([n, f]) => { const t = f(l); if (n.textContent !== t) n.textContent = t; })));
      const solved = (n, c) => {
        n.classList.add('ok'); $$('.opt', n).forEach((b, i) => { b.disabled = true; b.classList.toggle('right', i === c.ans); }); $('.fb', n).innerHTML = `<p class="rl">${tex(c.rule)}</p>${c.f ? `<div class="fm">${tex(c.f)}</div>` : ''}${c.live ? '<p class="lv"></p>' : ''}`;
        if (c.live) { lives.push([$('.lv', n), c.live]); $('.lv', n).textContent = c.live(S.lab); }
      };
      const add = quiet => {
        const c = L.concept[k], n = node(`<article class="rule"><h3>${esc(c.q)}</h3><div class="opts">${c.opts.map(o => `<button type="button" class="opt">${esc(o)}</button>`).join('')}</div><div class="fb" aria-live="polite"></div></article>`); box.appendChild(n);
        $$('.opt', n).forEach((b, i) => { b.onclick = () => { if (i !== c.ans) { b.classList.add('wrong'); $('.fb', n).innerHTML = `<p class="try">再看一次實驗台：${esc(c.no)}</p>`; $('.more', pb).open = true; return; } solved(n, c); step3(); }; });
        if (quiet) solved(n, c); else if (k) n.scrollIntoView({ block: 'nearest', behavior: WL.reduced() ? 'auto' : 'smooth' }); k++;
      };
      const step3 = () => { if (k > save().concept) WL.store.set(id, { concept: k }); const all = k >= L.concept.length; if (all) { mark(); foot('接受挑戰', true, () => go(3)); } else { foot(`再看一個（${k} / ${L.concept.length}）`, true, () => { add(); wait(); }); } };
      const wait = () => foot(`選出你觀察到的（${k} / ${L.concept.length}）`, false, () => go(3), true);
      while (k < reached) add(true); if (k < L.concept.length) { add(); wait(); } else step3();
    }

    // ④ 挑戰：先在實驗台做到，再回答題庫題
    function challenge() {
      needLab(); const lab = S.lab, op = L.op, Q = WL.questionsOf(L);
      const doOp = () => {
        clean(); S.base = Object.assign({}, lab.p, op.setup); if (op.targets) lab.targets = op.targets; if (op.clear) op.clear(lab); S.reset();
        pb.innerHTML = say('happy', '這次不給步驟，用剛才的規律做到它。') + `<h2>${esc(op.text)}</h2><p class="prog" aria-live="polite"></p><div class="ctls"></div><details class="hint"><summary>${icon('bulb')}給我提示</summary><p>${esc(op.hint)}</p></details><div class="fb" aria-live="polite"></div>`;
        WL.controls($('.ctls', pb), S, op.controls); foot('達成後繼續', false, () => ask(0), true);
        let held = 0, done = false;
        off.push(S.onTick(l => {
          if (done) return; if (op.prog) { const t = op.prog(l); if ($('.prog', pb).textContent !== t) $('.prog', pb).textContent = t; }
          held = op.test(l) ? held + 1 : 0; if (held < 4) return;
          done = true; WL.store.set(id, { op: true }); WL.confetti(); mark(); $('.fb', pb).innerHTML = `<div class="good">${WL.bobo('joy')}<p>${esc(op.done)}</p></div>`; foot('換你回答問題', true, () => ask(0));
        }));
      };
      const ask = i => { clean(); lab.targets = null; if (i >= Q.length) return finish(); WL.quiz(pb, foot, Q[i], i, Q.length, id, () => { const need = Q.filter(x => !x.bonus); if (need.every(x => (WL.store.get().quiz[x.key] || {}).ok) && !save().quiz) { WL.store.set(id, { quiz: true }); } mark(); ask(i + 1); }); };
      const finish = () => {
        const st = WL.stars(L), all = st.every(Boolean), nx = WL.lessons[no]; if (all) WL.confetti();
        pb.innerHTML = `<div class="fin">${WL.bobo(all ? 'joy' : 'happy')}${WL.starRow(st)}<h2>${all ? '這一關全部完成' : '差一點就全拿到了'}</h2><p>${all ? '你已經可以回答：' + esc(L.question) : ''}</p>
          <ul>${[['完成所有小任務', 1], ['達成實驗台挑戰', 3], ['答對題庫題', 3]].map((t, i) => `<li class="${st[i] ? 'ok' : ''}">${icon(st[i] ? 'check' : 'star')}${t[0]}${st[i] ? '' : `<button type="button" class="link" data-g="${t[1]}">回去補</button>`}</li>`).join('')}</ul>
          <button type="button" class="btn soft wide" data-g="3">${icon('retry')}重新挑戰</button><a class="btn soft wide" target="_blank" rel="noopener" href="${WL.ORIGIN}wave-optics/wave_optics_review.html#${L.origin}">讀完整教材（原網站）</a></div>`;
        $$('[data-g]', pb).forEach(b => { b.onclick = () => go(+b.dataset.g); });
        foot(nx ? `下一關：${esc(nx.title)}` : '去解開實驗室密碼', true, () => { location.hash = nx ? 'level-' + nx.id : 'vault'; });
      };
      doOp();
    }

    $$('.steps button', root).forEach((b, i) => { b.onclick = () => go(i); });
    const s = save(); go(s.predict == null ? 0 : !WL.stars(L)[0] ? 1 : s.concept < 3 ? 2 : 3);
    return clean;
  };

  // ---------- 題庫題 ----------
  WL.quiz = (pb, foot, item, i, total, lid, next) => {
    const q = item.q, multi = q.type === 'multi', D = WL.store.get().quiz; let tries = 0, over = false; const pick = new Set();
    pb.innerHTML = `<div class="qh"><span>${item.bonus ? '加分題' : `第 ${i + 1} 題`}</span><span class="dots">${Array.from({ length: total }, (_, k) => `<i class="${k < i ? 'ok' : k === i ? 'on' : ''}"></i>`).join('')}</span></div>
      <h3 class="q">${tex(q.q)}</h3><div class="opts">${q.opts.map((o, k) => `<div><button type="button" class="opt" aria-pressed="false">${tex(o.t)}</button><p class="why" hidden></p></div>`).join('')}</div>
      <details class="hint"><summary>${icon('bulb')}給我提示</summary><p>${tex(item.hint)}</p></details><div class="fb" aria-live="polite"></div>`;
    const B = $$('.opt', pb), W = $$('.why', pb), fb = $('.fb', pb);
    const ready = () => foot('送出答案', pick.size > 0, send, false);
    B.forEach((b, k) => { b.onclick = () => { if (over) return; B.forEach(x => x.classList.remove('wrong')); if (!multi) pick.clear(); pick.has(k) ? pick.delete(k) : pick.add(k); B.forEach((x, j) => x.setAttribute('aria-pressed', pick.has(j))); ready(); }; });
    const end = ok => {
      over = true; B.forEach((b, k) => { b.disabled = true; b.classList.toggle('right', !!q.opts[k].c); if (q.opts[k].why) { W[k].innerHTML = tex(q.opts[k].why); W[k].hidden = false; } });
      fb.innerHTML = `<div class="${ok ? 'good' : 'soso'}">${WL.bobo(ok ? 'joy' : 'think')}<p><b>${ok ? (tries === 1 ? '一次就答對！' : '想通了，答對！') : '看看每個選項的理由，再往下走。'}</b><br>${tex(q.exp)}</p></div>`;
      foot(i + 1 < total ? '下一題' : '看成果', true, next); if (!ok) { const again = node(`<button type="button" class="link">${icon('retry')}重做這題</button>`); again.onclick = () => WL.quiz(pb, foot, item, i, total, lid, next); pf().prepend(again); }
      fb.scrollIntoView({ block: 'nearest', behavior: WL.reduced() ? 'auto' : 'smooth' });
    };
    const pf = () => pb.parentElement.querySelector('.pf');
    function send() {
      tries++; const ok = q.opts.every((o, k) => !!o.c === pick.has(k)), e = D[item.key] || (D[item.key] = { lesson: lid, first: tries === 1 && ok, ok: false }); if (ok) e.ok = true; WL.store.save();
      if (item.record) WL.recordAnswer(q, [...pick].sort().map(k => 'ABCDE'[k]).join(''));
      if (ok) return end(true); if (tries >= 2) return end(false);
      const bad = [...pick].filter(k => !q.opts[k].c); B.forEach((b, k) => b.classList.toggle('wrong', bad.includes(k)));
      fb.innerHTML = `<div class="soso">${WL.bobo('oops')}<p><b>還差一點，再想一次。</b><br>${bad.length ? tex(q.opts[bad[0]].why) : '你選的都對，但還有漏掉的選項。'}</p></div>`;
      $('.hint', pb).open = true; pick.clear(); B.forEach(b => b.setAttribute('aria-pressed', false)); ready();
    }
    ready();
  };

  // ---------- 自由實驗：給老師投影、學生隨手玩 ----------
  WL.viewFree = (root, id) => {
    const L = WL.lessons.find(x => x.id === id) || WL.lessons[0];
    root.innerHTML = `<div class="wrap level"><header class="lv-head"><div><h1 tabindex="-1">自由實驗${WL.spark}</h1><p>${esc(L.question)}直接拖、直接調，自己找答案。</p></div></header>
      <nav class="picker" aria-label="選擇實驗台">${WL.lessons.map(x => `<a href="#free-${x.id}" ${x === L ? 'aria-current="page"' : ''}>${esc(x.title)}</a>`).join('')}</nav>
      <section class="bench"><div class="stage"></div><aside class="panel"><div class="pb"><div class="ctls"></div><details class="hint"><summary>${icon('bulb')}可以試什麼？</summary><ul>${L.missions.map(m => `<li>${esc(m.text)}</li>`).join('')}</ul></details></div>
      <div class="pf flat"><a class="btn next" href="#level-${L.id}">照步驟學這一關${icon('next')}</a></div></aside></section><p class="foot-note"></p></div>`;
    const on = $('.picker [aria-current]', root); on.parentElement.scrollLeft = on.offsetLeft - 40;
    const lab = WL.labs[L.lab](), S = WL.Stage($('.stage', root), lab); $('.foot-note', root).innerHTML = icon('info') + `<span>${esc(lab.note)}</span>`; WL.controls($('.ctls', root), S);
  };
})();
