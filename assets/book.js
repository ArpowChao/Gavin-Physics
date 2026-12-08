/* 圖解書風格：依課本章別上色、把標題前的表情符號換成線條圖示、圖解改用方格紙底 */
(function () {
  const H = document.documentElement;
  H.classList.add('gp-book');
  const course = /\/gsat\//.test(location.pathname) ? 'gsat' : /\/wave-optics\//.test(location.pathname) ? 'wave' : null;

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
    ['.handout-section-title', null], ['.fcheck-q', null], ['.feature-trap-desc', null],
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
  let timer = 0;
  function run() { timer = 0; H.dataset.ch = chapter(); const main = document.getElementById('main-content') || document.querySelector('main') || document.body; decorate(main); }
  function start() {
    run();
    new MutationObserver(() => { if (!timer) timer = setTimeout(run, 30); }).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', () => setTimeout(run, 30));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
