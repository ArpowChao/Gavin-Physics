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
