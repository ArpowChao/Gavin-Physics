/*
 * 3D 麵包板。模擬器是 breadboard3d.html（電壓、電流真的有算），用訊息溝通。
 */
WL.labs.board = () => {
  let fr, ready = false, queue = [], small = null, asked = new Set(), pos = {}, lastAsk = 0; const { C } = WL;
  const send = m => { if (fr && ready) fr.contentWindow.postMessage(m, '*'); else queue.push(m); };
  const isSmall = () => !!lab.see || !!lab.p.mini;
  const load = () => { small = isSmall(); lab.nets = new Set(); lab.st = { sw: [], led: [], warn: 0 }; asked.clear(); pos = {}; Object.assign(lab.at3, { from: '', sel: '', flip: false, wires: 0, turned: false }); send({ type: 'bb3d-set', ex: lab.p.bug ? null : lab.p.ex, bug: lab.p.bug, mini: small }); };
  const onMsg = e => { const d = e.data || {}; if (!fr || e.source !== fr.contentWindow) return; if (d.type === 'bb3d-ready') { ready = true; queue.splice(0).forEach(send); } if (d.type === 'bb3d-state') { lab.st = d; lab.S.changed(); } if (d.type === 'bb3d-at') { Object.assign(pos, d.pos); Object.assign(lab.at3, d.info); } if (d.type === 'bb3d-msg') WL.toast(d.text); if (d.type === 'bb3d-solved') { lab.solved[d.id] = true; WL.beep(880, .2); lab.S.changed(); } };
  const lab = WL.dlab({
    note: '拖曳空白處可以轉視角，滾輪或兩指可以放大。點一個孔、再點另一個孔，就能接線。', p: { ex: 'AND', bug: '', mini: false, net: '' }, st: { sw: [], led: [], warn: 0 }, solved: {},
    controls: [{ key: 'ex', type: 'seg', label: '載入接好的電路', options: [['LED', '點亮 LED'], ['NOT', 'NOT'], ['AND', 'AND'], ['OR', 'OR'], ['NAND', 'NAND'], ['NOR', 'NOR']] }, { key: 'bug', type: 'seg', label: '除錯題', options: [['LED', '燈不會亮'], ['FLOAT', '開關沒作用'], ['AND', '接錯的 AND']] },
      { key: 'net', type: 'seg', label: '哪些孔是相通的？', options: [['e12', '中間的一直排'], ['T+10', '紅線旁：＋'], ['T-10', '藍線旁：−']] },
      { key: 'pa', type: 'button', label: '按開關 A', act: () => send({ type: 'bb3d-press', i: 0 }) }, { key: 'pb', type: 'button', label: '按開關 B', act: () => send({ type: 'bb3d-press', i: 1 }) }, { key: 'chk', type: 'button', label: '檢查修好了沒', act: () => send({ type: 'bb3d-check' }) }],
    onParam(k) { if (k.includes('net')) { send({ type: 'bb3d-net', hole: lab.p.net }); if (lab.p.net) lab.nets.add(lab.p.net); return; } if (k.includes('ex') && lab.p.ex) { lab.p.bug = ''; load(); } else if (k.includes('bug') && lab.p.bug) { lab.solved['DBG3_' + lab.p.bug] = false; load(); } },
    reset() { if (lab.p.bug) lab.solved['DBG3_' + lab.p.bug] = false; load(); },
    mount(n) { n.innerHTML = '<iframe title="3D 麵包板模擬器" src="breadboard3d.html"></iframe>'; fr = n.firstChild; addEventListener('message', onMsg); }, unmount() { removeEventListener('message', onMsg); },
    /** 虛影要指的東西在 3D 裡的位置：每隔一下問一次，轉了視角也跟得上 */
    at3: {}, where(k) { asked.add(k); return pos[k] || null; }, ask3(now) { if (now - lastAsk > 160 && asked.size) { lastAsk = now; send({ type: 'bb3d-where', names: [...asked] }); } },
    render() { if (small !== isSmall()) { small = isSmall(); send({ type: 'bb3d-mini', mini: small }); } }, lit: () => !!lab.st.led[0], sw: i => +!!lab.st.sw[i],
    readouts: () => [...lab.st.sw.slice(0, 2).map((v, i) => [`開關 ${'AB'[i]}`, v ? '按下' : '放開', C.brand, 'st']), ['LED', lab.lit() ? '亮' : '暗', lab.lit() ? '#147A50' : C.muted, 'st']], describe: () => `麵包板電路，LED ${lab.lit() ? '亮' : '暗'}`,
  });
  return lab;
};
