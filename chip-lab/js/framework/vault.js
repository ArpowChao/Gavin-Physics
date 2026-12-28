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
