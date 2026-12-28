/*
 * helper.js：幫跟不上的同學。
 *   1. 名詞小卡：教學文字裡的專有名詞可以點，會用一句話說明。
 *   2. 先會這些更順：關卡開頭列出還沒學的先備關卡。
 */
(function () {
  const { $, $$, esc, node } = WL;
  const G = {
    '二進位': '只用 0 和 1 記數的方法。從右到左，每一格代表 1、2、4、8。|count', '進位': '這一格滿了，歸零，往左邊那一格加 1。|bits', '晶片': '看進來的 0 和 1，決定要送出什麼的小零件。|bus', '輸入': '進到晶片裡的 0 或 1。|bus', '輸出': '晶片送出來的 0 或 1。|bus',
    '邏輯閘': '會做判斷的小零件，像 OR、AND、NOT。|bus', '真值表': '把每一種輸入，和它的輸出都列出來的表。|bus', 'OR': '「或」：只要有一個 1，結果就是 1。|bus', 'AND': '「而且」：全部都是 1，結果才是 1。|micro', 'NOT': '「不是」：1 變 0，0 變 1。|fridge', 'XOR': '兩個不一樣，結果才是 1。|stair', 'NAND': 'AND 的相反：兩個都是 1 才得 0。|nand',
    '感應器': '自動的開關，偵測到東西就送出 1。|car', '電晶體': '用電控制的小開關。像細水管的水推開門，大水管就通了。|npn', '電阻': '讓流過去的電變少的零件。|npn', '接地': '電的終點，圖上畫成三條橫線。|npn', '+5V': '電的起點。|npn', 'LED': '一種小燈，電只能往一個方向走。|board', '麵包板': '有很多小孔的板子，零件插上去就能接電路。|board', '全加器': '會把三個 0 或 1 加起來的電路：A、B，和右邊來的進位。|adder', 'ASCII': '大家約好的字母號碼表，大寫 A 是 65。|sign',
  };
  const RE = new RegExp(Object.keys(G).sort((a, b) => b.length - a.length).map(k => /^[A-Z]+$/.test(k) ? `(?<![A-Za-z])${k}(?![A-Za-z])` : k.replace('+', '\\+')).join('|'), 'g'), WHERE = '.say p, .good p, .task p, .given p, .notes li';
  /** 每一段裡，同一個名詞只標第一次。按鈕裡的字不標 */
  const mark = p => {
    if (p.dataset.gl || p.querySelector('button')) return; p.dataset.gl = 1; const seen = new Set(), W = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), T = []; while (W.nextNode()) T.push(W.currentNode);
    T.forEach(t => { let last = 0; const f = document.createDocumentFragment(); for (const m of t.data.matchAll(RE)) { if (seen.has(m[0])) continue; seen.add(m[0]); f.append(t.data.slice(last, m.index), node(`<span role="button" tabindex="0" class="gl" data-gl-k="${esc(m[0])}">${esc(m[0])}</span>`)); last = m.index + m[0].length; } if (last) { f.append(t.data.slice(last)); t.replaceWith(f); } });
  };
  const main = $('#main'), scan = () => $$(WHERE, main).forEach(mark); let wait = 0;
  new MutationObserver(() => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; scan(); }); }).observe(main, { childList: true, subtree: true });
  let pop = null; const close = () => { if (pop) { pop.remove(); pop = null; } };
  const open = b => {
    close(); const k = b.dataset.glK, [text, id] = G[k].split('|'), L = WL.lessons.find(x => x.id === id), here = location.hash.includes(id); pop = node(`<div class="gpop" role="dialog" aria-label="${esc(k)}">${k === '電晶體' ? `<svg class="gw" viewBox="60 0 350 276"><rect x="60" width="350" height="276" rx="24" fill="#0b1928"/>${WL.kit.water(1)}</svg>` : WL.bird('teach')}<div><b>${esc(k)}</b><p>${esc(text)}</p>${here ? '' : `<a href="#level-${id}">去第 ${WL.lessons.indexOf(L) + 1} 關學</a>`}</div></div>`);
    (document.fullscreenElement || document.body).appendChild(pop); const r = b.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight; pop.style.left = WL.clamp(r.left + r.width / 2 - w / 2, 10, innerWidth - w - 10) + 'px'; const low = innerHeight - (innerWidth < 900 ? 78 : 10) - h; pop.style.top = WL.clamp(r.bottom + 8 <= low ? r.bottom + 8 : r.top - h - 8, 10, low) + 'px';
  };
  /** 還沒學過電晶體就切到那個畫法：先用一張小卡說明它是什麼 */
  document.addEventListener('click', e => { const v = e.target.closest('[data-v="tr"]'); if (!v || WL.stars(WL.lessons.find(x => x.id === 'npn'))[0]) return; v.dataset.glK = '電晶體'; setTimeout(() => open(v), 30); });
  document.addEventListener('click', e => { const b = e.target.closest('.gl'); if (b) { e.stopPropagation(); open(b); } else if (!e.target.closest('.gpop a')) close(); }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); const b = e.target.closest && e.target.closest('.gl'); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(b); } }); addEventListener('scroll', close, { passive: true }); addEventListener('hashchange', close);

  const view = WL.viewLevel;
  WL.viewLevel = (root, id) => {
    const off = view(root, id), L = WL.lessons.find(x => x.id === id), todo = (L.need || []).filter(k => !WL.stars(WL.lessons.find(x => x.id === k))[0]);
    if (todo.length) $('.lv-head>div', root).appendChild(node(`<p class="need">先學過這些會比較順：${todo.map(k => { const l = WL.lessons.find(x => x.id === k); return `<a href="#level-${k}">第 ${WL.lessons.indexOf(l) + 1} 關 ${esc(l.title)}</a>`; }).join('')}</p>`));
    return off;
  };
})();
