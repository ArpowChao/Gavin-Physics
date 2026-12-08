/* 圖解書風格：依課本章別上色、把標題前的表情符號換成線條圖示、圖解改用方格紙底 */
(function () {
  const H = document.documentElement;
  H.classList.add('gp-book');
  const path = location.pathname;
  const course = /\/gsat\//.test(path) ? 'gsat' : /\/wave-optics\//.test(path) ? 'wave' : null;
  const courseSite = /\/(electromag|physics-i|physics-v)\//.test(path);
  const isHome = /^\/(index\.html)?$/.test(path.replace(/^\/Gavin-Physics/i, ''));
  if (isHome) H.classList.add('gp-home');

  const P = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"';
  const ICON = {
    calc: `<svg ${P}><rect x="4" y="3" width="12" height="18" rx="2"/><path d="M7.5 8h5M7.5 12h5M7.5 16h2.5"/><path d="M14 18.5l5.5-5.5 1.8 1.8-5.5 5.5H14z"/></svg>`,
    lens: `<svg ${P}><circle cx="10" cy="10" r="6"/><path d="M14.5 14.5l6 6"/></svg>`,
    gear: `<svg ${P}><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>`,
    warn: `<svg ${P}><path d="M12 3l10 18H2z" fill="#f2c94c" stroke="#3a3330"/><path d="M12 10v5M12 18v.3" stroke="#3a3330"/></svg>`,
    doc: `<svg ${P}><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></svg>`,
    check: `<svg ${P}><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.5l3 3 5-6"/></svg>`,
  };
  const TITLES = [
    ['.formula-card-title', 'calc'], ['.feature-bridge-title', 'gear'], ['.feature-trap-title', 'warn'],
    ['.q-card-title', 'doc'], ['.self-check-title', 'check'], ['.feature-trigger-title', null],
    ['.handout-section-title', null], ['.fcheck-q', null], ['.feature-trap-desc', null], ['.node-route-action strong', null], ['.gp-labs-head h2', null],
  ];
  const EMOJI = /^[\s←-⇿⌀-⏿☀-➿⬀-⯿️‍\u{1F000}-\u{1FAFF}]+/u;

  function firstText(el) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let t; while ((t = w.nextNode())) if (t.nodeValue.trim()) return t;
    return null;
  }
  function stripEmoji(el, extra) {
    const t = firstText(el); if (!t) return;
    let v = t.nodeValue.replace(EMOJI, '');
    if (extra) v = v.replace(extra, '');
    if (v !== t.nodeValue) t.nodeValue = v;
  }
  function chapter() {
    if (courseSite) { const c = location.hash.match(/(?:course|chapter|section)\/(\d+)/); return c ? String((+c[1] - 1) % 6 + 1) : ''; }
    const m = location.hash.match(/node-(N\d\d)/);
    if (!m || !course || !window.GP_NODE_SEC) return '';
    const tag = GP_NODE_SEC.tag(course, m[1]).replace(/^必修\s*/, '');
    const n = parseInt(tag, 10);
    if (course === 'wave') return { 1: '3', 2: '2', 3: '4', 4: '1' }[n] || '';   // 選修Ⅲ：波=藍、聲=洋紅、折射=青、干涉繞射=紫
    return String(n || '');
  }
  function decorate(root) {
    TITLES.forEach(([sel, ico]) => root.querySelectorAll(sel).forEach(el => {
      if (el.dataset.bk) return; el.dataset.bk = '1';
      stripEmoji(el, sel === '.feature-trap-desc' ? /^避坑指南：/ : null);
      if (ico) el.insertAdjacentHTML('afterbegin', `<span class="bk-ico" aria-hidden="true">${ICON[ico]}</span>`);
    }));
    root.querySelectorAll('.anchor-line').forEach(el => { if (el.dataset.bk) return; el.dataset.bk = '1'; stripEmoji(el, /^大腦錨點[：:]\s*/); });
    root.querySelectorAll('.formula-card svg[viewBox], .edu-card svg[viewBox], .feature-guide-box svg[viewBox], .q-card svg[viewBox], .formula-desc svg').forEach(s => {
      if (s.classList.contains('bk-fig') || s.closest('.bk-ico, button')) return;
      const r = s.getBoundingClientRect(); if (r.width >= 180 && r.height >= 90) s.classList.add('bk-fig');
    });
  }
  const CODE = /^\s*P[A-Z][a-z]-[ⅠⅡⅢⅣⅤVv]+[a-z]?-\d/;
  function hideCodes(root) {
    root.querySelectorAll('.chips > *, .tag, .chip').forEach(el => { if (CODE.test(el.textContent)) el.classList.add('bk-hide'); });
  }
  const HOME_COLORS = ['#16968a', '#7b4fa6', '#2e74c0', '#e0771f', '#c2337a', '#5f9e2a', '#8a6d3b'];
  function homeColors() {
    const main = document.querySelector('main'); if (!main) return;
    let i = -1, col = HOME_COLORS[0];
    [...main.children].forEach(el => {
      if (el.tagName === 'H2' || el.classList.contains('practice')) { i++; col = HOME_COLORS[i % HOME_COLORS.length]; }
      if (i >= 0) el.style.setProperty('--sc', col);
    });
  }
  const CH_COL = { 1: '#7b4fa6', 2: '#c2337a', 3: '#2e74c0', 4: '#16968a', 5: '#e0771f', 6: '#5f9e2a' };
  function chapterCards(root) {      // 電磁學／選修Ⅰ／選修Ⅴ 首頁的章卡片：各章顏色
    root.querySelectorAll('.chapter-number').forEach(el => {
      const n = parseInt((el.textContent.match(/\d+/) || [])[0], 10); if (!n) return;
      const card = el.closest('a, article, section, li, div'); if (card) { card.style.setProperty('--bk', CH_COL[(n - 1) % 6 + 1]); card.classList.add('bk-chcard'); }
    });
  }
  let timer = 0;
  function run() { timer = 0; H.dataset.ch = chapter(); const main = document.getElementById('main-content') || document.querySelector('main') || document.body; decorate(main); hideCodes(main); chapterCards(main); if (isHome) homeColors(); }
  function start() {
    run();
    new MutationObserver(() => { if (!timer) timer = setTimeout(run, 30); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', () => setTimeout(run, 30));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
