/*
 * domstage.js：讓「真實物件」也能當實驗台。框架的 stage.js 只會畫 canvas；實驗台設了 dom: true，就改用這裡的舞台。
 * 對外的介面（set／preset／reset／onTick…）和 WL.Stage 一樣，所以 lesson.js、vault.js 不用改。
 */
(function () {
  const { $, esc, icon } = WL, canvasStage = WL.Stage, stopCanvas = WL.stopStage; let live = null;
  WL.dlab = o => Object.assign({ dom: true, see: null, on(k) { return !this.see || this.see.includes(k); }, readouts: () => [], describe: () => '', update() {}, render() {}, controls: [] }, o);

  WL.Stage = (host, lab, opt) => {
    if (live) live.destroy(); if (!lab.dom) return canvasStage(host, lab, opt); stopCanvas(); opt = opt || {};
    host.innerHTML = `<div class="stage-tools" role="toolbar" aria-label="舞台工具"><div class="tl"><div class="group spd" hidden><button type="button" data-t="norm" aria-pressed="true">正常速度</button><button type="button" data-t="slow" aria-pressed="false">${icon('slow')}慢動作</button></div>
        <div class="group vw" hidden><button type="button" data-v="gate">邏輯閘</button><button type="button" data-v="tr">電晶體</button></div></div>
      <div class="circles"><button type="button" class="circle" data-t="pause" aria-label="暫停" hidden>${icon('pause')}</button><button type="button" class="circle" data-t="full" aria-label="全螢幕">${icon('full')}</button></div></div>
      <div class="dom" role="group"></div><div class="cap" hidden></div><div class="readouts"></div>`;
    const el = $('.dom', host), ro = $('.readouts', host), cap = $('.cap', host), T = t => $(`[data-t=${t}]`, host); let raf = 0, last = 0, tick = 0, paused = false, slow = false, subs = [], base0 = null;
    const paint = () => {
      lab.render(); const R = lab.readouts().filter(r => !r[3] || lab.on(r[3])); ro.hidden = !R.length; ro.style.setProperty('--n', R.length);
      ro.innerHTML = R.map(r => `<div><span>${esc(r[0])}</span><b style="color:${r[2] || WL.C.ink}">${r[1]}</b>${base0 && base0[r[0]] && base0[r[0]] !== r[1] ? `<small>原本 ${base0[r[0]]}</small>` : ''}</div>`).join('');
      const c = lab.cap && lab.cap(); cap.hidden = !c; if (c) { cap.className = 'cap ' + (c.bad ? 'bad' : ''); cap.innerHTML = (c.bad ? WL.bird('oops') : '') + `<p>${esc(c.t)}</p>`; }
      const v = $('.vw', host); v.hidden = !(lab.hasView && lab.on('tr')); v.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === lab.p.view)); el.setAttribute('aria-label', lab.describe());
    };
    const frame = t => { raf = requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!paused) lab.update(dt * (slow ? .25 : 1)); if (++tick % 6 === 0) subs.forEach(f => f(lab)); };
    const setPause = v => { paused = v; T('pause').setAttribute('aria-label', v ? '播放' : '暫停'); T('pause').innerHTML = icon(v ? 'play' : 'pause'); }, setSlow = v => { slow = v; T('slow').setAttribute('aria-pressed', v); T('norm').setAttribute('aria-pressed', !v); };
    T('pause').onclick = () => setPause(!paused); T('slow').onclick = () => setSlow(true); T('norm').onclick = () => setSlow(false); T('full').onclick = () => WL.fullscreen(host.closest('.bench') || host);
    if (lab.anim) { $('.spd', host).hidden = false; T('pause').hidden = false; }
    host.querySelectorAll('.vw button').forEach(b => { b.onclick = () => S.set({ view: b.dataset.v }); });
    const S = live = {
      lab, host, inputs: [], onTick(f) { subs.push(f); return () => { subs = subs.filter(x => x !== f); }; },
      was(v) { base0 = v ? Object.fromEntries(lab.readouts().map(r => [r[0], r[1]])) : null; paint(); }, slow: setSlow, pause: setPause, mute() {},
      changed() { S.inputs.forEach(f => f()); paint(); }, set(p) { Object.assign(lab.p, p); lab.onParam && lab.onParam(Object.keys(p)); S.changed(); },
      reset() { Object.assign(lab.p, S.base); lab.reset && lab.reset(); setPause(false); S.changed(); }, base: Object.assign({}, lab.p),
      preset(p) { S.base = Object.assign({}, lab.p0, p); S.reset(); }, destroy() { cancelAnimationFrame(raf); lab.unmount && lab.unmount(); subs = []; if (live === S) live = null; },
    };
    lab.p0 = Object.assign({}, lab.p); lab.S = S; lab.mount(el, S); if (opt.preset) S.preset(opt.preset); else { lab.reset && lab.reset(); S.changed(); } raf = requestAnimationFrame(frame); return S;
  };
  WL.stopStage = () => { if (live) live.destroy(); stopCanvas(); };

  /** 讓 SVG 裡的物件可以用滑鼠、手指和鍵盤操作 */
  WL.tap = (root, sel, fn) => { const hit = e => { const n = e.target.closest(sel); return n && root.contains(n) ? n : null; }; root.addEventListener('click', e => { const n = hit(e); if (n) fn(n); }); root.addEventListener('keydown', e => { if (e.key !== 'Enter' && e.key !== ' ') return; const n = hit(e); if (n) { e.preventDefault(); fn(n); } }); };
  let ac; WL.beep = (f, d) => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.05, ac.currentTime); g.gain.exponentialRampToValueAtTime(.0005, ac.currentTime + (d || .09)); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + (d || .09)); } catch (e) { /* 沒有聲音也能玩 */ } };
})();
