/*
 * 字母燈箱。八個開關 → 一個號碼 → 一個英文字母（ASCII）。三個按鈕其實就是 AND、OR、XOR，但是這一關還沒教，所以不寫出來。
 */
WL.labs.sign = () => {
  const { C } = WL, W = [128, 64, 32, 16, 8, 4, 2, 1], isL = () => /[A-Za-z]/.test(String.fromCharCode(lab.p.code)); let el;
  const op = f => l => { if (isL()) { l.last = String.fromCharCode(l.p.code); l.p.code = f(l.p.code); WL.beep(660); l.used++; } else WL.toast('先撥出一個英文字母'); };
  const lab = WL.dlab({
    note: '電腦裡的每個英文字母都有一個號碼，這套號碼叫 ASCII。號碼再寫成八個 0 和 1。',
    p: { code: 65 }, used: 0, last: '', ch: () => (lab.p.code >= 33 && lab.p.code < 127 ? String.fromCharCode(lab.p.code) : ''), letter: isL,
    controls: [
      { key: 'let', type: 'seg', label: '直接選一個字母', options: [['A', 'A'], ['a', 'a'], ['H', 'H'], ['z', 'z']] },
      { key: 'up', type: 'button', label: '變大寫：把 32 關掉', act: op(c => c & 223) }, { key: 'low', type: 'button', label: '變小寫：把 32 打開', act: op(c => c | 32) }, { key: 'swap', type: 'button', label: '大小寫互換：撥一下 32', act: op(c => c ^ 32) },
    ],
    onParam(k) { if (k.includes('let')) { lab.p.code = lab.p.let.charCodeAt(0); lab.p.let = null; } }, reset() { lab.used = 0; },
    mount(n) { el = n; WL.tap(n, '[data-w]', b => { lab.p.code ^= +b.dataset.w; WL.beep(lab.p.code & +b.dataset.w ? 620 : 420); lab.S.changed(); }); },
    render() {
      const c = lab.p.code, ch = lab.ch(), ok = isL();
      const sw = W.map((w, i) => { const x = 28 + i * 94, on = c & w, key = w === 32 && lab.on('key'); return `<g data-w="${w}" tabindex="0" role="button" aria-pressed="${!!on}" aria-label="代表 ${w} 的開關"><rect x="${x}" y="352" width="86" height="130" rx="18" fill="${on ? '#FFF1C4' : '#fff'}" stroke="${key ? C.orange : on ? C.yellow : '#D5DAF0'}" stroke-width="${key ? 6 : on ? 4 : 3}"/><text x="${x + 43}" y="386" text-anchor="middle" font-size="25" font-weight="800" fill="${on ? '#7A5A00' : C.muted}">${w}</text><rect x="${x + 17}" y="400" width="52" height="28" rx="14" fill="${on ? C.brand : '#C5CBDD'}"/><circle cx="${x + (on ? 55 : 31)}" cy="414" r="10" fill="#fff"/><text x="${x + 43}" y="466" text-anchor="middle" font-size="28" font-weight="800" fill="${on ? C.brand : '#8790AB'}">${on ? 1 : 0}</text></g>`; }).join('');
      el.innerHTML = `<svg viewBox="0 0 800 500">${`<path d="M400 26V46M330 46h140" stroke="#4A4F78" stroke-width="8" stroke-linecap="round"/><rect x="270" y="46" width="260" height="276" rx="26" fill="#2B2562"/><rect x="288" y="64" width="224" height="240" rx="16" fill="${ch ? '#FFF3C9' : '#463D92'}"/><text x="400" y="${ch && 'gjpqy'.includes(ch) ? 224 : 248}" text-anchor="middle" font-size="190" font-weight="800" fill="#2B2562">${WL.esc(ch)}</text>${ch ? '' : '<text x="400" y="196" text-anchor="middle" font-size="26" font-weight="700" fill="#C9C2F7">這號碼不是字</text>'}`}${W.map((w, i) => c & w ? `<path d="M${71 + i * 94} 352C${71 + i * 94} 330 400 344 400 322" fill="none" stroke="${C.yellow}" stroke-width="4"/>` : '').join('')}${WL.bird(ok ? 'joy' : 'think', 'x="566" y="150" width="172" height="172"')}${sw}</svg>`;
    },
    readouts: () => [['開關加起來', W.filter(w => lab.p.code & w).join(' + ') || '0', C.muted, 'sum'], ['號碼', lab.p.code + '', C.brand, 'num'], ['燈箱', lab.ch() || '—', '#B23F12', 'ch']], describe: () => `開關代表號碼 ${lab.p.code}，燈箱顯示 ${lab.ch() || '空白'}`,
  });
  return lab;
};
