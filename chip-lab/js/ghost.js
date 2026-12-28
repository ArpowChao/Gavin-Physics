/*
 * ghost.js：虛影示範。一隻半透明的手，在該點、該拖的地方演一次；學生一動手就消失，停住幾秒才再出現。
 *
 * 寫在 do／wait／op 裡的 ghost（逗號隔開，照順序演；也可以是 l => 字串）：
 *   k:a=1　點圖上的開關 a（=1 表示已經是 1 就略過）　　w:32=1　字母燈箱的開關　　c:b4=1　畫布上的開關或船
 *   v:tr　切換畫法　　b:3　打開收銀機的一格　　g:0　拿商品　　cut　剪刀　　cell　點一格　　draw　按住畫一筆
 *   btn:字　seg:字　tog:字　控制區的按鈕、選項、切換鈕　　sweep:標題　在那一組選項上掃過去（不洩漏答案）　　csweep／gsweep　掃過開關或船／商品
 *   f:名稱　3D 麵包板裡的東西（btn0、led、flip、del、h:孔、w:孔-孔）　　fwire:孔>孔　接一條線　　frot　拖曳轉視角　　sel:CSS　任何元素
 * demo：學生按「給我提示」或「示範一次」時才演的完整做法；沒寫就用 ghost。
 */
(function () {
  const { $, $$, node } = WL, HAND = '<svg viewBox="-4 -4 56 66"><path d="M16 5a6 6 0 0 1 12 0v19l11 3c5 1.400 7 4.500 6.200 9l-2 11c-1 5.500-4.500 9-10 9H24c-4.500 0-7-1.700-9.500-5.500L4 35c-2.500-4 1.800-8.500 6-6l6 3.600z"/></svg>';
  let live = null;

  // ───────── 找到目標在畫面上的位置 ─────────
  const rectOf = n => { if (!n) return null; const r = n.getBoundingClientRect(); if (!r.width) return null; const o = { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, n }; if (n.ownerSVGElement) for (const [fx, fy] of [[.5, .5], [.5, .35], [.35, .6], [.6, .3], [.3, .3], [.7, .7], [.5, .8], [.2, .5], [.8, .5]]) { const x = r.left + r.width * fx, y = r.top + r.height * fy, e = document.elementFromPoint(x, y); if (e && n.contains(e)) { o.px = x; o.py = y; break; } } return o; };
  const has = (sel, t, root) => $$(sel, root).find(b => b.textContent.trim().includes(t));
  const inCanvas = (root, p) => { const c = $('.stage canvas', root); if (!c || !p) return null; const r = c.getBoundingClientRect(); return { x: r.left + p[0], y: r.top + p[1], w: p[2] || 40, h: p[3] || p[2] || 40, n: c }; };
  const inFrame = (root, p) => { const c = $('.stage iframe', root); if (!c || !p) return null; const r = c.getBoundingClientRect(); return { x: r.left + p[0], y: r.top + p[1], w: p[2] || 34, h: p[3] || p[2] || 34, n: c }; };
  const parse = (str, l, root) => {
    if (typeof str === 'function') str = str(l); const out = [], stage = $('.stage', root), panel = $('.panel', root);
    (str || '').split(',').map(s => s.trim()).filter(Boolean).forEach(s => {
      const i = s.indexOf(':'), t = i < 0 ? s : s.slice(0, i); let [v, want] = i < 0 ? [''] : s.slice(i + 1).split(/=(?=[01]$)/); const add = (label, get, o) => out.push(Object.assign({ label, get }, o));
      const at = x => want != null && +!!x === +want;
      if (t === 'k') { if (!at(l.p[v])) add('點一下', () => rectOf($(`[data-k="${v}"]`, stage))); }
      else if (t === 'w') { if (!at(l.p.code & +v)) add('點一下', () => rectOf($(`[data-w="${v}"]`, stage))); }
      else if (t === 'c') { if (!at(l.p[v])) add('點一下', () => inCanvas(root, l.spot(v))); }
      else if (t === 'v') { if (l.p.view !== v) add('先切到這裡', () => rectOf($(`[data-v="${v}"]`, stage))); }
      else if (t === 'g') add('點一下', () => rectOf($(`[data-g="${v}"]`, stage)));
      else if (t === 'b') add('點一下打開', () => rectOf($(`[data-b="${v}"]`, stage)));
      else if (t === 'cut') add('點剪刀', () => rectOf($('[data-cut]', stage)));
      else if (t === 'cell') add('點一格', () => inCanvas(root, l.spot('cell')));
      else if (t === 'draw') add('按住，拖著畫', () => inCanvas(root, l.path()[0]), { path: () => l.path().map(p => inCanvas(root, p)), thick: () => l.path()[0][2] });
      else if (t === 'btn') add('按這個', () => rectOf(has('.ctls .btn', v, panel)));
      else if (t === 'seg') add('選這個', () => rectOf(has('.seg button', v, panel)));
      else if (t === 'tog') add('點一下', () => rectOf(has('.tog', v, panel)));
      else if (t === 'rec') add('記下來', () => rectOf($('.rec', panel)));
      else if (t === 'sel') add('點一下', () => rectOf($(v, root)));
      else if (t === 'sweep') { const g = () => { const n = $$('[role=group],.ctl,.ctls>*', panel).find(x => x.textContent.trim().startsWith(v) && $('.seg button,button', x)); return n ? $$('button', n) : []; }; add('挑一個試試', () => rectOf(g()[0]), { sweep: () => g().map(rectOf) }); }
      else if (t === 'csweep') add('挑一個點點看', () => inCanvas(root, l.spot('b8')), { sweep: () => ['b8', 'b4', 'b2', 'b1'].map(k => inCanvas(root, l.spot(k))) });
      else if (t === 'gsweep') add('挑兩樣', () => rectOf($('[data-g]', stage)), { sweep: () => $$('[data-g]', stage).map(rectOf) });
      else if (t === 'f') add(v.startsWith('w:') ? '點這條線' : v === 'del' ? '按刪除' : v === 'flip' ? '按這個' : '點一下', () => inFrame(root, l.where(v)));
      else if (t === 'fwire') { const [a, b] = v.split('>'); if (!l.at3.from) add('先點這個孔', () => inFrame(root, l.where('h:' + a))); add('再點這個孔', () => inFrame(root, l.where('h:' + b)), { from: () => inFrame(root, l.where('h:' + a)) }); }
      else if (t === 'frot') add('按住空白處，拖一下', () => inFrame(root, l.where('blank')), { path: () => { const p = l.where('blank'); return p ? [0, .25, .5, .75, 1].map(f => inFrame(root, [p[0] + (f - .5) * p[4], p[1], 30])) : []; } });
    });
    return out;
  };

  // ───────── 演出 ─────────
  /** cfg：{ root, S, script(demo) → 字串, over() → 已經做到了, auto } */
  WL.ghost = cfg => {
    if (live) live.stop(); const { root, S } = cfg, l = S ? S.lab : { p: {} };
    const el = node(`<div class="ghost" aria-hidden="true"><svg class="gline"><polyline/></svg><i class="gring"></i><div class="ghand">${HAND}</div><b class="glab"></b><b class="gdown">往下捲，按鈕在下面</b></div>`), hand = $('.ghand', el), ring = $('.gring', el), lab = $('.glab', el), line = $('polyline', el), down = $('.gdown', el);
    let raf = 0, tm = 0, list = [], i = 0, t = 0, last = 0, loops = 0, pos = null, from = null, demo = false, on = false, dead = false;
    const calm = WL.reduced();
    const hide = () => { on = false; cancelAnimationFrame(raf); el.classList.remove('on'); };
    const arm = ms => { clearTimeout(tm); if (!dead) tm = setTimeout(show, ms); };
    const show = again => {
      if (dead) return; if (!root.isConnected) return G.stop(); if (cfg.over()) return hide();
      if (document.hidden || $('dialog[open]')) return arm(3000);
      list = parse(cfg.script(demo), l, root); if (!list.length) { hide(); return arm(2000); } (document.fullscreenElement || document.body).appendChild(el); i = 0; t = 0; pos = from = null; if (again !== true) loops = 0; on = true; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    };
    const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
    /** 目標有沒有真的看得到：在畫面裡，而且沒有被別的東西蓋住 */
    const seen = r => { const lo = innerWidth < 900 ? innerHeight - 66 : innerHeight - 4; if (r.y < 60 || r.y > lo || r.x < 0 || r.x > innerWidth) return false; const e = document.elementFromPoint(r.x, r.y); return !e || e === r.n || r.n.contains(e) || e.contains(r.n) || !!(r.n.closest && e.closest('svg') && e.closest('svg') === r.n.closest('svg')); };
    const place = (x, y, press, r, text) => {
      hand.style.transform = `translate(${x}px,${y}px) scale(${1 - press * .14})`; lab.textContent = text; const w = lab.offsetWidth, right = x + 44 + w < innerWidth - 6; lab.style.transform = `translate(${right ? x + 42 : Math.max(6, x - w - 14)}px,${Math.min(innerHeight - 40, y + 14)}px)`;
      if (r) { const p = 5; ring.style.cssText = `width:${r.w + p * 2}px;height:${r.h + p * 2}px;transform:translate(${r.x - r.w / 2 - p}px,${r.y - r.h / 2 - p}px)`; } ring.classList.toggle('hit', press > .5); ring.hidden = !r;
    };
    const tick = now => {
      if (!on) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!root.isConnected) return G.stop(); if (cfg.over()) return hide();
      const a = list[i], r = a && a.get(); if (l.ask3) l.ask3(now);
      if (!r) { el.classList.remove('on'); t += dt; if (t > 1.500) { t = 0; from = null; if (++i >= list.length) { hide(); arm(4000); } } return; }
      if (!seen(r)) { const below = r.y > innerHeight * .5 || $('.panel', root) && $('.panel', root).contains(r.n); el.classList.add('on'); el.classList.toggle('far', true); down.textContent = below ? '往下捲，按鈕在下面' : '往上捲，在圖上操作'; return; }
      el.classList.remove('far'); el.classList.add('on'); t += dt; line.setAttribute('points', ''); if (!pos) pos = { x: r.x + 70, y: r.y + 80 }; if (!from) { from = { ...pos }; t = dt; }
      const mv = calm ? 0 : .7; let x, y, press = 0, end, box = r;
      if (a.path) { const P = a.path().filter(Boolean), n = P.length - 1, d = 1.600, f = Math.max(0, Math.min(1, (t - mv - .3) / d)), k = Math.min(n - 1, Math.floor(f * n)), g = f * n - k; x = P[k].x + (P[k + 1].x - P[k].x) * g; y = P[k].y + (P[k + 1].y - P[k].y) * g; press = t > mv + .15 && t < mv + .3 + d + .2 ? 1 : 0; end = mv + d + 1.100; box = null; if (t > mv) { const pts = P.slice(0, k + 1).map(p => `${p.x},${p.y}`); pts.push(`${x},${y}`); line.setAttribute('points', pts.join(' ')); line.style.strokeWidth = a.thick ? a.thick() : 5; line.classList.toggle('dash', !a.thick); } }
      else if (a.sweep) { const P = a.sweep().filter(Boolean), d = .62, k = Math.min(P.length - 1, Math.max(0, Math.floor((t - mv) / d))), q = P[k], z = P[Math.max(0, k - 1)], f = k ? ease((t - mv - k * d) / .3) : 1; x = z.x + (q.x - z.x) * f; y = z.y + (q.y - z.y) * f; box = q; end = mv + d * P.length + .3; }
      else { x = r.px || r.x; y = r.py || r.y; press = t > mv + .12 && t < mv + .42 ? 1 : 0; end = mv + 1.150; if (a.from) { const q = a.from(); if (q) { line.setAttribute('points', `${q.x},${q.y} ${x},${y}`); line.style.strokeWidth = 5; line.classList.add('dash'); } } }
      if (t < mv) { const f = ease(t / mv); x = from.x + (x - from.x) * f; y = from.y + (y - from.y) * f; box = f > .7 ? box : null; }
      pos = { x, y }; place(x, y, press, box, a.label);
      if (t > end) { t = 0; from = null; if (++i >= list.length) { i = 0; if (++loops >= (demo ? 2 : 3)) { demo = false; hide(); arm(cfg.once ? 1e9 : 9000); } else { on = false; cancelAnimationFrame(raf); el.classList.remove('on'); clearTimeout(tm); tm = setTimeout(() => show(true), 1100); } } }
    };
    /** 學生動手了：馬上讓開，停住一陣子再出現，只演還沒做的部分 */
    const touch = e => { if (e && e.target.closest && (e.target.closest('.gl,.gpop,[data-demo],.tipb') || !e.target.closest('.stage,.panel'))) return; hide(); demo = false; if (cfg.once) return G.stop(); arm(5500); };
    const onMsg = e => { if ((e.data || {}).type === 'bb3d-touch') touch(); };
    document.addEventListener('pointerdown', touch, true); document.addEventListener('keydown', touch, true); addEventListener('message', onMsg);
    const G = live = { play() { demo = true; arm(0); }, stop() { dead = true; hide(); clearTimeout(tm); el.remove(); document.removeEventListener('pointerdown', touch, true); document.removeEventListener('keydown', touch, true); removeEventListener('message', onMsg); if (live === G) live = null; } };
    if (cfg.auto) arm(1300); return G;
  };

  // ───────── 接到關卡 ─────────
  /** 記錄表：把開關撥到這一列要的樣子，再按「記下來」 */
  const recGhost = (st, l, got) => { const n = got().findIndex(x => !x), row = st.rec.rows[n]; if (!row) return ''; if (row.test(l)) return 'rec'; return row.need ? Object.entries(row.need).filter(([k, v]) => +!!l.p[k] !== v).map(([k, v]) => `${st.rec.by || 'k'}:${k}=${v}`).join(',') + ',rec' : st.rec.ghost || ''; };
  const str = (g, l) => typeof g === 'function' ? g(l) : g;
  WL.onStep = c => {
    const { root, S, st, op, was, over, got } = c, l = S.lab, it = op || (st.do || st.wait), pb = $('.pb', root), pf = $('.pf', root); if (!op && !st.rec && !(it && it.ghost)) return () => {}; if (op && !op.ghost) return () => {};
    const script = demo => op ? str(demo && op.demo || op.ghost, l) : st.rec ? recGhost(st, l, got) : str(demo && it.demo || it.ghost, l);
    const G = WL.ghost({ root, S, script, over, auto: !was });
    const b = node(`<button type="button" class="link" data-demo>${HAND}示範一次</button>`); b.onclick = () => { G.play(); if (innerWidth < 900) $('.bench', root).scrollIntoView({ block: 'start', behavior: WL.reduced() ? 'auto' : 'smooth' }); }; (op ? $('.hint', pb) : $('.tipb', pb) || $('.act2', pb)).insertAdjacentElement(op || $('.tipb', pb) ? 'beforebegin' : 'afterend', b);
    const tip = $('.tipb', pb); if (tip) tip.addEventListener('click', () => G.play()); const h = $('.hint', pb); if (op && h) h.addEventListener('toggle', () => { if (h.open && op.demo) G.play(); });
    return () => { G.stop(); b.remove(); };
  };
  // 自由實驗：剛進來時演一次基本操作
  const free = WL.viewFree, stageOf = WL.Stage; let cur = null; WL.Stage = (...a) => (cur = stageOf(...a));
  WL.viewFree = (root, id) => { const off = free(root, id), L = WL.lessons.find(x => x.id === id) || WL.lessons[0], s = L.freeGhost || (WL.teach[L.id].steps.map(x => x.do && x.do.ghost).find(Boolean)); const G = s ? WL.ghost({ root: $('.level', root), S: cur, script: () => str(s, cur.lab), over: () => false, auto: true, once: true }) : null; return () => { if (G) G.stop(); if (off) off(); }; };
  const vault = WL.viewVault; if (vault) WL.viewVault = root => { const off = vault(root), G = $('.spot', root) ? WL.ghost({ root, script: () => 'sel:.spot', over: () => !$('.spot', root), auto: !$('.spot.has', root), once: true }) : null; return () => { if (G) G.stop(); if (off) off(); }; };
})();
