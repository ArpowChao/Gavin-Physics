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
  const pine = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="2" rx="17" ry="5" fill="#2B5B52" opacity=".14"/><path d="M-3 -10h6v12h-6z" fill="#8A6246"/><path d="M0 -62L15 -36H8L20 -10H-20L-8 -36H-15z" fill="${c || '#4FA57F'}"/><path d="M0 -62L-15 -36H-8L-20 -10H-4z" fill="#fff" opacity=".13"/></g>`;
  const rock = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-20 0L-13 -17L2 -23L16 -14L21 0z" fill="#A9A4CF"/><path transform="translate(${x} ${y}) scale(${s})" d="M-13 -17L2 -23L-2 -9L-20 0z" fill="#C6C2E4"/>`;
  const gem = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -30L9 -18L6 0H-6L-9 -18z" fill="${c}"/><path d="M0 -30L-9 -18L-6 0H-1z" fill="#fff" opacity=".35"/></g>`;
  const flower = (x, y, c) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/><circle cx="${x}" cy="${y}" r="1.500" fill="#fff"/>`;
  const steam = (x, y, d) => `<path class="steam" style="animation-delay:${d}s" d="M${x} ${y}q-9 -11 0 -22t0 -22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`;
  const ripple = (x, y, w) => `<path d="M${x} ${y}q${w / 4} -5 ${w / 2} 0t${w / 2} 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55"/>`;
  const isle = (x, y) => `<ellipse cx="${x}" cy="${y + 27}" rx="62" ry="22" fill="#5FA6DF" opacity=".5"/><ellipse cx="${x}" cy="${y + 20}" rx="55" ry="19" fill="#F7E7C4"/><ellipse cx="${x}" cy="${y + 15}" rx="47" ry="15" fill="#A9DDB2"/>`;
  const scenery = () => {
    const S = D.spots, tw = [], star = Array.from({ length: 150 }, (_, i) => { const x = -800 + (i * 7919) % 3200, y = -480 + (i * 104729) % 530; if (i % 6) return `<circle cx="${x}" cy="${y}" r="1.500" fill="#fff" opacity=".75"/>`; tw.push(`<circle class="tw" style="animation-delay:${i % 5 * .6}s" cx="${x}" cy="${y}" r="2.600" fill="#fff"/>`); return ''; }).join('');
    return `<svg class="land" viewBox="-800 -500 3200 1800" aria-hidden="true" preserveAspectRatio="none">
      <defs><linearGradient id="lkS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1D2147"/><stop offset=".62" stop-color="#4B41AE"/><stop offset="1" stop-color="#B9A5EE"/></linearGradient>
        <linearGradient id="lkM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A5DCB"/><stop offset="1" stop-color="#A79DEB"/></linearGradient>
        <linearGradient id="lkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C5E8CF"/><stop offset="1" stop-color="#DDF3DF"/></linearGradient>
        <radialGradient id="lkW" cx=".5" cy=".55" r=".62"><stop offset="0" stop-color="#6FB3EE"/><stop offset="1" stop-color="#A6D8F8"/></radialGradient></defs>
      <rect x="-800" y="-500" width="3200" height="700" fill="url(#lkS)"/>${star}<circle cx="1330" cy="52" r="25" fill="#FFF3C9"/><circle cx="1341" cy="45" r="22" fill="#5046B2"/>
      <path d="M-800 40L-640 -60L-470 60L-300 -30L-120 74L20 -20L150 70L300 -10L430 66L520 20L700 60L1180 60L1290 100L1400 40L1520 96L1660 0L1830 80L2000 -30L2200 60L2400 -20V320H-800z" fill="#6054C2"/>
      <path d="M-800 150L-600 70L-420 160L-200 90L40 150L210 100L330 150L470 58Q500 44 540 46H1170Q1210 46 1240 74L1330 170L1450 140L1640 170L1860 100L2100 170L2400 110V400H-800z" fill="url(#lkM)"/>
      <path d="M470 58Q500 44 540 46H1170Q1210 46 1240 74L1206 80L1176 64L1120 78L1060 62L980 80L900 62L820 78L740 62L660 80L590 62L530 80z" fill="#fff" opacity=".85"/>
      <path d="M-800 230Q-300 170 60 196T420 186Q640 176 830 186T1260 190Q1480 176 1740 206T2400 200V1300H-800z" fill="url(#lkG)"/>
      <path d="M36 170Q20 90 150 74T400 92Q470 120 470 220T430 420Q330 470 160 446T36 300z" fill="#DAD5F3"/><path d="M52 186Q60 112 160 98T392 112Q442 130 448 200" fill="none" stroke="#fff" stroke-width="5" opacity=".5"/>
      <path d="M1186 214Q1300 170 1450 230T1560 420Q1560 560 1470 700T1150 726Q1040 700 1060 630T1190 520Q1210 440 1190 380T1186 214z" fill="#FBE6D6"/>
      <path d="M250 620Q420 560 620 586T980 606Q1010 680 960 740T600 764T270 740z" fill="#C3EBC4"/>
      <path d="M-800 560Q-300 520 30 560T260 640Q230 760 60 800T-800 860z" fill="#F7E7C4"/><path d="M-800 620Q-300 566 0 604T196 668Q170 744 30 770T-800 1000z" fill="#8FCBF4"/>${ripple(-40, 660, 70)}${ripple(10, 720, 60)}${ripple(-180, 700, 80)}
      <path d="M816 70q-8 40 4 74t-6 76h52q-10 -40 2 -78t-6 -72z" fill="#BFE4FF"/><path d="M828 80q-4 60 4 130M848 80q6 60 -4 130" fill="none" stroke="#fff" stroke-width="4" opacity=".8" class="fall"/>
      <path d="${LAKE}" fill="#F7E7C4" stroke="#F7E7C4" stroke-width="30" stroke-linejoin="round"/><path id="lkpath" d="${LAKE}" fill="url(#lkW)"/>
      <ellipse cx="842" cy="216" rx="46" ry="10" fill="#fff" opacity=".6"/>
      ${[[610, 300, 60], [790, 376, 70], [900, 430, 80], [640, 470, 60], [1000, 340, 50], [820, 520, 70], [1060, 470, 46]].map(q => ripple(...q)).join('')}
      <g transform="translate(872 450)"><path d="M-26 0h52l-10 15h-32z" fill="#F07F45"/><path d="M0 -40V0" stroke="#8A6246" stroke-width="4"/><path d="M3 -38L26 -6H3z" fill="#fff"/></g>
      ${['fringe', 'em', 'refract', 'doppler', 'wave', 'induct', 'home'].map(k => isle(S[k][0], S[k][1])).join('')}
      <path d="M196 640L300 664M196 652L300 676" stroke="#B98352" stroke-width="7"/>${[0, 1, 2, 3, 4].map(i => `<path d="M${204 + i * 20} ${634 + i * 5}v26" stroke="#8A6246" stroke-width="6"/>`).join('')}
      <g transform="translate(76 300)"><path d="M-44 34Q-46 -34 0 -40T46 34z" fill="#8D83C9"/><path d="M-27 34Q-28 -16 0 -20T28 34z" fill="#3A2F7A"/><path d="M-32 34V-6M32 34V-6M-36 -8H36" stroke="#8A6246" stroke-width="7"/></g>
      ${gem(262, 296, 1, '#9A7BEA')}${gem(280, 300, .7, '#7FC4FF')}${gem(246, 302, .6, '#FF9A6B')}${gem(456, 266, .8, '#7FC4FF')}${gem(66, 412, .8, '#9A7BEA')}${rock(276, 150, 1)}${rock(300, 158, .6)}${rock(270, 424, .9)}
      <g transform="translate(1494 330)"><ellipse cx="0" cy="0" rx="62" ry="24" fill="#EBC9B0"/><ellipse cx="0" cy="-3" rx="52" ry="18" fill="#8ED5E8"/></g>
      <g transform="translate(1180 706)"><ellipse rx="40" ry="14" fill="#EBC9B0"/><ellipse cy="-2" rx="32" ry="10" fill="#8ED5E8"/></g>
      <g transform="translate(1246 70)"><path d="M-26 26V0H26V26z" fill="#E9E6FC"/><path d="M-28 0A28 26 0 0 1 28 0z" fill="#fff"/><path d="M4 -26L20 -46L30 -38L14 -16z" fill="#FFC83D"/><path d="M-6 26V10H6V26z" fill="#6054C2"/></g>
      ${[[24, 520, .9], [250, 520, 1], [290, 540, .8], [440, 520, .9], [470, 560, 1.100], [1050, 590, .8], [1200, 250, .8], [1390, 240, 1], [1430, 420, .9], [1580, 600, 1.200], [1550, 720, 1], [1300, 760, .9], [230, 780, 1], [1040, 780, .9], [500, 244, .8], [470, 430, .7], [-60, 470, 1.200], [-140, 440, 1], [-220, 500, 1.300], [1660, 460, 1.300], [1740, 540, 1.100], [1700, 700, 1.400], [1820, 380, 1.200], [-120, 330, 1], [-260, 300, 1.200], [1700, 260, 1]].map((q, i) => pine(q[0], q[1], q[2], ['#4FA57F', '#5FB68D', '#3F9474'][i % 3])).join('')}
      ${[[430, 740, '#FF9A6B'], [450, 752, '#FFC83D'], [622, 752, '#fff'], [640, 660, '#FFC83D'], [808, 742, '#FF9A6B'], [826, 752, '#fff'], [440, 664, '#fff'], [990, 740, '#FFC83D']].map(q => flower(...q)).join('')}
      <g transform="translate(${D.vault[0]} ${D.vault[1]})"><ellipse cy="26" rx="58" ry="17" fill="#8D83C9"/><path d="M-34 24L-20 -10M34 24L20 -10" stroke="#5B50B8" stroke-width="7"/></g>
    </svg><svg class="land fx" viewBox="-800 -500 3200 1800" aria-hidden="true">${tw.join('')}${steam(1474, 316, 0)}${steam(1496, 308, .9)}${steam(1518, 318, 1.700)}${steam(1180, 694, .5)}</svg>`;   // 會動的獨立一層，不用每一格重畫整片風景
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

  WL.viewLake = (root, pick) => {
    const Ls = WL.lessons, LV = id => Ls.find(L => L.id === id), full = id => WL.stars(LV(id)).every(Boolean), got = id => WL.stars(LV(id))[0], K = WL.COURSE;
    const nx = Ls.find(L => !WL.stars(L)[0]) || Ls.find(L => !full(L.id)), begun = Object.values(store.get().levels).some(s => s.predict != null), bk = WL.backTo && WL.backTo(), n = Ls.filter(L => got(L.id)).length;
    const cta = bk ? { id: bk.id, href: `#level-${bk.id}-${bk.at}`, t: `走回去：${WL.spotName(bk.id)} 第 ${bk.at} 步` } : nx ? { id: nx.id, href: `#home-${nx.id}`, t: `${begun ? '下一站' : '第一站'}：${WL.spotName(nx.id)}` } : { id: null, href: '#vault', t: '前往火箭發射台' };
    root.innerHTML = `<div class="lake"><h1 class="sr" tabindex="-1">${esc(K.lake.title)}</h1>
      <div class="world" style="width:${D.w}px;height:${D.h}px">${scenery()}
        <svg class="ways" viewBox="0 0 ${D.w} ${D.h}" aria-hidden="true">${ways.map((w, i) => { const q = lineOf(w); if (q.length < 2) return ''; const e = q[q.length - 1], r = q[Math.max(0, q.length - 4)], an = Math.atan2(e[1] - r[1], e[0] - r[0]) * 180 / Math.PI; return `<g data-i="${i}" style="--c:${COL[LV(w.a).ch - 1]}"><path d="M${q.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L')}"/><path class="hd" transform="translate(${f1(e[0])} ${f1(e[1])}) rotate(${f1(an)})" d="M-3 -8L11 0L-3 8z"/></g>`; }).join('')}</svg>
        ${D.places.map((p, i) => `<button type="button" class="place" data-ch="${i}" style="left:${p.x}px;top:${p.y}px;--c:${COL[i]}"><b>${p.n}</b><small>第 ${i + 1} 章　${esc(K.chapters[i])}</small></button>`).join('')}
        ${Ls.map(L => { const s = P(L.id); return `<button type="button" class="spot ${full(L.id) ? 'full' : got(L.id) ? 'got' : ''} ${cta.id === L.id ? 'nx' : ''}" data-id="${L.id}" style="left:${s[0]}px;top:${s[1]}px;--c:${COL[L.ch - 1]}"><i><svg viewBox="0 0 48 48" aria-hidden="true">${D.glyph[L.id]}</svg></i><span>${esc(s[2])}</span></button>`; }).join('')}
        <a class="rk" href="#vault" style="left:${D.vault[0]}px;top:${D.vault[1]}px"><svg viewBox="0 0 60 96" aria-hidden="true"><path d="M30 4Q48 24 46 62H14Q12 24 30 4z" fill="#fff" stroke="#5B50B8" stroke-width="3"/><circle cx="30" cy="36" r="8" fill="#9CCBF2" stroke="#5B50B8" stroke-width="3"/><path d="M14 48L3 68L15 64M46 48L57 68L45 64M20 62h20l-4 9H24z" fill="#FF793F" stroke="#5B50B8" stroke-width="3" stroke-linejoin="round"/></svg><span>火箭發射台</span></a>
        <div class="bird"><i class="float"></i><div class="bd"></div>${begun ? '' : `<p class="tipl">${esc(K.lake.tip)}</p>`}</div></div>
      <div class="bar"><div class="who"><b>${esc(K.lake.title)}</b><span>走過 ${n} / ${Ls.length} 個地方</span></div><a class="btn" href="${cta.href}" data-cta>${esc(cta.t)}${icon('next')}</a><button type="button" class="btn soft" data-all aria-pressed="false">${icon('share')}<span>概念地圖</span></button><a class="btn soft" href="#list">${icon('list')}<span>清單</span></a></div>
      <div class="zoom"><button type="button" data-z="1.3" aria-label="放大">＋</button><button type="button" data-z=".77" aria-label="縮小">－</button><button type="button" data-f aria-label="全螢幕">${icon('full')}</button></div>
      <aside class="card" hidden aria-live="polite"></aside></div>`;
    const el = $('.lake', root), world = $('.world', root), card = $('.card', root), bird = $('.bird', root), bd = $('.bd', bird), water = $('#lkpath', root);
    let s = 1, ox = 0, oy = 0, fit = 1, W = 0, H = 0, raf = 0, cam = null, sel = null, walk = null, keys = {}, last = 0, face = '', dead = false;

    // ---------- 鏡頭 ----------
    const wide = () => W >= 900, room = () => { if (card.hidden) return [0, 0]; return wide() ? [(card.classList.contains('left') ? 1 : -1) * (card.offsetWidth + 24), 0] : [0, card.offsetHeight]; };
    /** 地圖能移動的範圍 [左右最小, 最大, 上下最小, 最大]；說明卡打開時多讓一點，選到的地方才不會被蓋住 */
    const range = () => {
      const vw = D.w * s, vh = D.h * s, h = H - pad(), q = room(), cw = !card.hidden && wide() ? card.offsetWidth + 14 : 0, left = card.classList.contains('left');
      let x0 = Math.min(0, W - vw), x1 = Math.max(0, W - vw); if (vw <= W) x0 = x1 = (W - vw) / 2;
      if (cw && left) { x1 = Math.max(x1, Math.min(cw, W - vw + 60)); if (vw <= W) x0 = x1; } else if (cw) { x0 = Math.min(x0, Math.max(W - cw - vw, -60)); if (vw <= W) x1 = x0; }
      let y0 = Math.min(0, h - vh), y1 = 0; if (vh <= h) y0 = y1 = (h - vh) / 2; if (q[1]) y0 = Math.min(y0, H - q[1] - vh); return [x0, x1, y0, y1];
    };
    const hold = p => { const r = range(); return [Math.min(r[1], Math.max(r[0], p[0])), Math.min(r[3], Math.max(r[2], p[1]))]; };
    const pad = () => wide() ? 76 : 0;      // 桌機底部列佔的高度，地圖不會被它蓋住
    const paint = () => { if (!cam) [ox, oy] = hold([ox, oy]); world.style.setProperty('--ls', Math.min(1.450, Math.max(1, .9 / s)).toFixed(3)); world.style.transform = `translate(${f1(ox)}px,${f1(oy)}px) scale(${s.toFixed(4)})`; };
    const size = () => { const r = el.getBoundingClientRect(), first = !W; if (!r.width) return; const mid = [(W / 2 - ox) / s, (H / 2 - oy) / s]; W = r.width; H = r.height; fit = Math.max(wide() ? .58 : .68, Math.min(W / D.w, (H - pad()) / D.h)); const keep = !first && Math.abs(s - fit) > .001 && s > fit; if (!keep) s = fit; if (first) look(here, true); else { ox = W / 2 - mid[0] * s; oy = H / 2 - mid[1] * s; paint(); } };
    /** 把世界座標 p 帶到畫面中間（說明卡沒蓋到的那一塊） */
    const look = (p, now) => { const q = room(), cx = (W + q[0]) / 2, cy = (H - q[1]) / 2, to = hold([cx - p[0] * s, cy - p[1] * s]); if (now || WL.reduced()) { [ox, oy] = to; cam = null; paint(); } else cam = to; };
    const zoom = (k, x, y) => { const z = Math.min(1.900, Math.max(Math.min(fit, Math.max(.5, W / D.w)), s * k)), wx = (x - ox) / s, wy = (y - oy) / s; s = z; ox = x - wx * s; oy = y - wy * s; cam = null; paint(); };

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
    const chip = (q, back) => `<li><button type="button" data-to="${q.id}" style="--c:${COL[LV(q.id).ch - 1]}"><i><svg viewBox="0 0 48 48" aria-hidden="true">${D.glyph[q.id]}</svg></i><span><b>${esc(WL.spotName(q.id))}${back && got(q.id) ? '<em>學過了</em>' : ''}</b><small>${esc(q.why)}</small></span></button></li>`;
    const close = () => { sel = null; card.hidden = true; el.classList.remove('carded', 'cardl'); mark(); if (WL.reduced()) paint(); else cam = hold([ox, oy]); };
    const open = (id, quiet) => {
      const L = LV(id), pre = WL.before(id), aft = WL.next(id), old = sel, p = P(id), st = store.level(id); sel = id;
      card.hidden = false; el.classList.add('carded'); { const cut = v => [id, id, id, id, ...pre.map(q => q.id), ...aft.map(q => q.id)].filter(k => v ? P(k)[0] < 500 : P(k)[0] > 1100).length, a = cut(true), z = cut(false), l = a === z ? p[0] > D.w / 2 : a < z;   // 放在比較不會蓋到相關地點的那一邊
        card.classList.toggle('left', l); el.classList.toggle('cardl', l); } card.style.setProperty('--c', COL[L.ch - 1]);
      card.innerHTML = `<button type="button" class="cx" aria-label="關閉">${icon('x')}</button><p class="cn">第 ${Ls.indexOf(L) + 1} 關・${esc(WL.spotName(id))}</p><h2>${WL.clause(L.question)}</h2><div class="cgo"><a class="btn" href="#level-${id}">${got(id) ? '再走一次' : st.predict != null ? '繼續學' : '進去學'}${icon('next')}</a><a class="link" href="#free-${id}">直接玩實驗</a></div>
        ${pre.length ? `<h3 class="hp">先會這些，會比較好懂</h3><ul class="plist">${pre.map(q => chip(q, true)).join('')}</ul>` : '<p class="c0">這裡不用先學別的，可以直接開始。</p>'}
        ${aft.length ? `<h3 class="ha">學完可以接著去</h3><ul class="plist">${aft.map(q => chip(q)).join('')}</ul>` : ''}
        <details><summary>這一關的重點</summary><ul class="kc">${(L.top || []).map(q => `<li>${tex(WL.teach[id].steps[q - 1].note)}</li>`).join('')}</ul></details>`;
      card.scrollTop = 0; $('.cx', card).onclick = () => { close(); const b = $(`.spot[data-id="${id}"]`, root); if (b) b.focus({ preventScroll: true }); };
      $$('[data-to]', card).forEach(b => { b.onclick = () => open(b.dataset.to); });
      mark(); el.classList.add('used');
      // 兩地之間有概念連線，就沿著那條路走
      const w = old && ways.find(q => (q.a === old && q.b === id) || (q.b === old && q.a === id)), to = stand(id), from = here;
      const via = w && ((t) => { const u = w.a === old ? t : 1 - t, q = w.c(u); return [q[0] - 60 * (1 - Math.sin(Math.PI * t) * .7), q[1] + 30 * (1 - Math.sin(Math.PI * t) * .6)]; }), near = via && Math.hypot(via(0)[0] - from[0], via(0)[1] - from[1]) < 60;
      if (quiet) { put(to); mood('teach'); look(p, true); } else { go(to, near ? via : null, () => mood('teach')); look(p); }
      if (history.replaceState && location.hash !== '#home-' + id) history.replaceState(null, '', '#home-' + id);
    };

    // ---------- 操作 ----------
    const ptr = new Map(); let drag = null, pin = 0;
    const local = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', e => { if (e.target.closest('.card,.bar,.zoom')) return; ptr.set(e.pointerId, local(e)); if (ptr.size === 1) drag = { p: local(e), ox, oy, moved: false, on: e.target.closest('button,a') }; else { const q = [...ptr.values()]; pin = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (drag) drag.moved = true; } });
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
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    el.addEventListener('click', e => { if (el.dataset.dragged && !e.target.closest('.card,.bar,.zoom')) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener('wheel', e => { if (e.target.closest('.card')) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .0014), ...local(e)); }, { passive: false });
    $$('.spot', root).forEach(b => { b.onclick = () => open(b.dataset.id); });
    $$('.place', root).forEach(b => { b.onclick = () => { const c = +b.dataset.ch, first = Ls.find(L => L.ch === c + 1 && !got(L.id)) || Ls.find(L => L.ch === c + 1); open(first.id); }; });
    $$('[data-z]', root).forEach(b => { b.onclick = () => zoom(+b.dataset.z, W / 2, H / 2); }); $('[data-f]', root).onclick = () => WL.fullscreen(el);
    $('[data-cta]', root).onclick = e => { if (cta.href.startsWith('#home-')) { e.preventDefault(); open(cta.id); } };
    const all = $('[data-all]', root); all.onclick = () => { const v = !el.classList.contains('all'); el.classList.toggle('all', v); all.setAttribute('aria-pressed', v); el.classList.add('used'); if (v && sel) close(); if (v) { s = Math.min(fit, Math.max(.5, W / D.w)); look(W / D.w < .5 ? here : [D.w / 2, D.h / 2], true); } else { s = fit; look(here, true); } };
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
    if (!here) here = stand(cta.id || 'scale');
    const ob = new ResizeObserver(size); mood('happy'); put(here); size(); ob.observe(el);
    if (pick && P(pick)) open(pick, true); mark(); raf = requestAnimationFrame(tick);
    return () => { dead = true; cancelAnimationFrame(raf); ob.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur); };
  };
})();
