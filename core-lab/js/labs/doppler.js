/*
 * 第 6 關：都卜勒效應。wave：從上往下看波前；walk：車子不動、換人動，數同樣時間碰到幾個波；pass：救護車從水宮鳥面前開過；star：星系光譜的紅移與藍移。
 * 模型：每隔固定時間送出一圈波，波速固定；前方波長 = λ(1 − u)、後方 = λ(1 + u)，u 是波源速率和波速的比。
 */
WL.labs.doppler = () => {
  const { C, pen, clamp } = WL, c = 130, P = .46, LINES = [434, 486, 656]; const L0 = c * P, TW = 8 * P, WK = { no: [0, 3.5, '站著不動'], to: [-.25, 4.5, '朝車子跑'], away: [.25, 2.5, '離開車子'] }, HIT = { no: 8, to: 10, away: 6 };
  let trials = {}, wt = 0, t = 0, x = 0, rings = [], next = 0, W0 = 700, ac, osc, vol, pitch = 1;
  const lab = {
    note: '聲音的速率由空氣決定，和救護車的快慢無關。波源速率用「聲速的幾分之幾」表示。',
    see: null, on: k => !lab.see || lab.see.includes(k),
    p: { mode: 'wave', u: 0, ear: 'R', sound: false, z: 0, walk: 'no' }, seen: {},
    controls: [
      { key: 'u', type: 'range', label: '波源移動的速度', min: -.6, max: .6, step: .1, color: C.orange, fmt: v => Math.abs(v) < .05 ? '不動' : (v > 0 ? '向右 ' : '向左 ') + Math.abs(v).toFixed(1) + ' 倍聲速' },
      { key: 'ear', type: 'seg', label: '你站在哪一邊聽', options: [['L', '左邊'], ['R', '右邊']] },
      { key: 'sound', type: 'toggle', label: '開啟聲音（請先把音量調小）' },
      { key: 'walk', type: 'seg', label: '你怎麼動（救護車停著）', teach: true, options: [['no', '站著不動'], ['to', '朝車子跑'], ['away', '離開車子']] },
      { key: 'again', type: 'button', label: '再數一次', teach: true, act: l => l.trial() },
      { key: 'z', type: 'range', label: '星系的運動', min: -.1, max: .1, step: .02, teach: true, fmt: v => Math.abs(v) < .01 ? '不動' : v > 0 ? '遠離我們' : '靠近我們' },
    ],
    lamF: () => 1 - lab.p.u, lamB: () => 1 + lab.p.u,
    /** 選定的位置聽到的頻率，和原本的比值 */
    heard: () => 1 / (lab.p.ear === 'R' ? lab.lamF() : lab.lamB()),
    /** walk：重新開始數。人從固定位置出發，8 個週期內依序碰到 8、10、6 個波 */
    trial() { t = 0; wt = 0; x = W0 / 2 - L0 * 2.2; lab.fill(Object.keys(trials)); trials[lab.p.walk] = []; lab.seed(); rings.push({ x, t: 0 }); next = P; },
    hits: k => (trials[k] || []).length, counted: k => lab.hits(k) === HIT[k] && (lab.p.walk !== k || wt >= TW),
    /** 直接跳到後面的步驟時，補上前面已經數過的結果 */
    fill(ks) { ks.forEach(k => { if (k !== lab.p.walk && !lab.counted(k)) { trials[k] = Array.from({ length: HIT[k] }, (_, i) => (i + .5) * P / (1 - WK[k][0])); } }); },
    who: () => x + (WK[lab.p.walk][1] + WK[lab.p.walk][0] * Math.min(wt, TW) / P) * L0,
    pitch: () => pitch, passed: () => x > W0 * .75,
    /** 畫面一開始就有已經發出的波：往回推算前幾圈的位置 */
    seed() { const u = lab.p.mode === 'pass' ? .4 : lab.p.mode === 'walk' ? 0 : lab.p.u; rings = []; for (let j = 7; j > 0; j--) rings.push({ x: x - u * c * P * j, t: t - P * j }); next = 0; },
    reset() { if (lab.p.mode === 'walk') { trials = {}; return lab.trial(); } t = 0; x = lab.p.mode === 'pass' ? W0 * .14 : lab.p.u > 0 ? W0 * .42 : lab.p.u < 0 ? W0 * .58 : W0 / 2; if (lab.p.z == null) lab.p.z = 0; lab.seed(); },
    onParam(k) { if (k.includes('sound')) lab.p.sound ? lab.play() : lab.stop(); if (k.includes('u') || k.includes('mode')) lab.reset(); else if (k.includes('walk') && lab.p.mode === 'walk') lab.trial(); },
    play() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); osc = ac.createOscillator(); vol = ac.createGain(); vol.gain.value = 0; osc.type = 'triangle'; osc.frequency.value = 520; osc.connect(vol).connect(ac.destination); osc.start(); vol.gain.setTargetAtTime(.07, ac.currentTime, .05); } catch (e) { lab.p.sound = false; } },
    stop() { try { if (osc) { const o = osc; vol.gain.setTargetAtTime(0, ac.currentTime, .03); setTimeout(() => o.stop(), 160); } } catch (e) {} osc = null; lab.p.sound = false; },
    update(dt) {
      t += dt; if (lab.p.mode === 'star') return; const wk = lab.p.mode === 'walk', u = lab.p.mode === 'pass' ? .4 : wk ? 0 : lab.p.u;
      if (wk) { const w1 = Math.min(TW, wt + dt), v = 1 - WK[lab.p.walk][0], T = trials[lab.p.walk]; while (T.length < HIT[lab.p.walk] && (T.length + .5) * P / v <= w1 + 1e-6) T.push((T.length + .5) * P / v); wt = w1; }
      x += u * c * dt; next -= dt;
      if (next <= 0) { next += P; rings.push({ x, t }); } rings = rings.filter(r => (t - r.t) * c < W0 * 1.1);
      const lo = lab.p.mode === 'pass' ? -W0 * .05 : W0 * (u > 0 ? .42 : .26), hi = lab.p.mode === 'pass' ? W0 * 1.1 : W0 * (u > 0 ? .74 : .58); if (u > 0 && x > hi || u < 0 && x < lo) { if (lab.p.mode === 'pass') lab.seen.pass = true; x = u > 0 ? lo : hi; lab.seed(); }
      if (lab.p.mode === 'pass') { const dx = W0 / 2 - x, d = Math.hypot(dx, 90); pitch = 1 / (1 - u * dx / d); } else pitch = wk ? 1 - (wt < TW ? WK[lab.p.walk][0] : 0) : lab.heard();
      if (osc) osc.frequency.setTargetAtTime(520 * pitch, ac.currentTime, .04);
    },
    star(g, W, H) {
      const z = lab.p.z || 0, X = nm => W * .1 + (nm - 380) / 340 * W * .8; g.fillStyle = '#171B3A'; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) pen.dot(g, (i * 7919) % 997 / 997 * W, (i * 104729) % 991 / 991 * H, 1.2, 'rgba(255,255,255,.5)');
      const gx = W * .5 + z * 900, gy = H * .3, sz = 1 - z * 2; g.save(); g.translate(gx, gy); g.rotate(-.4); for (let k = 0; k < 2; k++) for (let i = 0; i < 70; i++) { const a = i / 11 + k * Math.PI + t * .15, r = (6 + i * .9) * sz; pen.dot(g, r * Math.cos(a) * 1.3, r * Math.sin(a) * .55, 2.6 - i * .02, i % 3 ? '#C5BDFF' : '#FFD68A'); } pen.dot(g, 0, 0, 12 * sz, '#FFF0C2'); g.restore();
      if (Math.abs(z) > .01) { const d = z > 0 ? 1 : -1; pen.text(g, z > 0 ? '離我們越來越遠' : '朝我們靠近', gx, gy + 78, { align: 'center', size: 15, w: 700, color: '#fff', halo: false }); }
      const bar = (y, sh, name) => { const G = g.createLinearGradient(X(380), 0, X(720), 0);[[0, '#6B2BD9'], [.2, '#3355FF'], [.36, '#1FC3D6'], [.47, '#2FBF4B'], [.62, '#F2E22B'], [.76, '#FF8A1F'], [.9, '#E5261F'], [1, '#8E1010']].forEach(q => G.addColorStop(q[0], q[1])); g.fillStyle = G; g.beginPath(); g.roundRect(X(380), y, X(720) - X(380), 38, 8); g.fill(); LINES.forEach(l => { const q = X(l * (1 + sh)); if (q < X(716)) pen.line(g, q, y + 2, q, y + 36, '#0C0E1F', 4); }); pen.text(g, name, X(380), y - 14, { size: 14, w: 700, color: '#fff', halo: false }); };
      bar(H * .57, 0, '實驗室裡的光譜（不動）'); bar(H * .78, z, '從星系收到的光譜'); pen.text(g, '← 波長短', X(380), H * .78 + 56, { size: 13, color: '#C5CCE8', halo: false }); pen.text(g, '波長長 →', X(720), H * .78 + 56, { align: 'right', size: 13, color: '#C5CCE8', halo: false });
      if (Math.abs(z) > .01) LINES.forEach(l => { const q = X(l * (1 + z)); if (q < X(716)) pen.line(g, X(l), H * .57 + 42, q, H * .78 - 4, 'rgba(255,255,255,.45)', 1.6, [4, 5]); });
    },
    ambu(g, X, Y, k, flip) { g.save(); g.translate(X, Y); g.scale(flip ? -k : k, k); g.fillStyle = '#fff'; g.strokeStyle = '#7E88A8'; g.lineWidth = 2; g.beginPath(); g.roundRect(-34, -36, 62, 28, 6); g.fill(); g.stroke(); g.fillStyle = '#BBD6FF'; g.beginPath(); g.roundRect(12, -31, 13, 12, 3); g.fill(); g.fillStyle = '#E5412F'; g.fillRect(-20, -29, 5, 15); g.fillRect(-25, -24, 15, 5); g.fillStyle = Math.sin(t * 14) > 0 ? '#FF5A3D' : '#395FE9'; g.beginPath(); g.roundRect(-8, -43, 14, 7, 3); g.fill(); [-20, 16].forEach(d => { pen.dot(g, d, -6, 7, C.ink); pen.dot(g, d, -6, 2.6, '#fff'); }); g.restore(); },
    /** 車子停著，人在動：上面看圈圈碰到人，下面把每一次碰到記成一條線，三種動法排在一起比 */
    walk(g, W, H) {
      const s = W < 520, y1 = H * (s ? .56 : .62), cy = 62 + (y1 - 62) * .55, k = lab.p.walk, bx = lab.who(), v = WK[k][0], T = trials[k] || [], hit = T.length && wt < TW && wt - T[T.length - 1] < .13;
      g.save(); g.beginPath(); g.rect(0, 0, W, y1); g.clip(); rings.forEach(r => { const R = (t - r.t) * c; g.beginPath(); g.arc(r.x, cy, R, 0, 7); g.strokeStyle = `rgba(85,71,220,${clamp(.75 - R / W * .75, .08, .75)})`; g.lineWidth = 3; g.stroke(); }); g.restore();
      lab.ambu(g, x, cy + 18, s ? .8 : 1.1, false); pen.text(g, '停著', x, cy + 34, { align: 'center', size: 13, w: 700, color: C.muted });
      if (hit) pen.dot(g, bx, cy, s ? 34 : 42, 'rgba(255,200,61,.55)'); WL.drawBird(g, hit ? 'wow' : 'happy', bx, cy + 30, s ? 56 : 70);
      if (v && wt < TW) pen.arrow(g, bx + Math.sign(v) * 34, cy + 40, bx + Math.sign(v) * 78, cy + 40, '#B23F12', 6);
      g.fillStyle = 'rgba(255,255,255,.88)'; g.fillRect(0, y1, W, H - y1); pen.line(g, 0, y1, W, y1, '#D5DBEE', 2);
      pen.text(g, '同樣的時間，碰到幾個波？', 16, y1 + 18, { size: s ? 13 : 15, w: 700, color: C.muted });
      const X0 = s ? 84 : 116, X1 = W - (s ? 58 : 76), h = (H - y1 - 32) / 3; ['no', 'to', 'away'].forEach((q, i) => { const Q = trials[q]; if (!Q) return; const y = y1 + 32 + h * (i + .5), on = q === k, col = on ? C.orange : C.brand; pen.text(g, WK[q][2], X0 - 10, y, { align: 'right', size: s ? 13 : 15, w: 700, color: on ? '#B23F12' : C.ink }); pen.line(g, X0, y, X1, y, '#C9D2EE', 3); if (on && wt < TW) pen.dot(g, X0 + wt / TW * (X1 - X0), y, 4, '#8993B0'); Q.forEach(a => pen.line(g, X0 + a / TW * (X1 - X0), y - h * .3, X0 + a / TW * (X1 - X0), y + h * .3, col, 5)); pen.text(g, Q.length + ' 個', X1 + 10, y, { size: s ? 15 : 19, w: 800, color: on ? '#B23F12' : C.ink }); });
    },
    draw(g, W, H) {
      if (Math.abs(W - W0) > 1) { W0 = W; lab.reset(); }
      if (lab.p.mode === 'star') return lab.star(g, W, H); if (lab.p.mode === 'walk') return lab.walk(g, W, H);
      const pass = lab.p.mode === 'pass', s = W < 520, cy = pass ? H * .42 : H * .5, u = pass ? .4 : lab.p.u;
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); rings.forEach(r => { const R = (t - r.t) * c; g.beginPath(); g.arc(r.x, cy, R, 0, 7); g.strokeStyle = `rgba(85,71,220,${clamp(.75 - R / W * .75, .08, .75)})`; g.lineWidth = 3; g.stroke(); }); g.restore();
      if (pass) { g.fillStyle = '#D5DBEE'; g.fillRect(0, cy + 20, W, 8); }
      // 救護車
      lab.ambu(g, x, cy + 18, s ? .8 : 1.1, u < 0);
      if (pass) { WL.drawBird(g, pitch > 1.15 ? 'wow' : 'happy', W / 2, H * .8 - 10, s ? 78 : 104); if (lab.on('tone')) { const y = H * .9, q = clamp((pitch - .6) / 1.1, 0, 1), bw = Math.min(300, W * .6); g.beginPath(); g.roundRect(W / 2 - bw / 2, y, bw, 12, 6); g.fillStyle = '#fff'; g.fill(); const q0 = W / 2 - bw / 2 + (1 - .6) / 1.1 * bw; pen.line(g, q0, y - 7, q0, y + 19, C.ink, 3); pen.text(g, '原本的音調', q0, y - 18, { align: 'center', size: 13, w: 700 }); pen.dot(g, W / 2 - bw / 2 + q * bw, y + 6, 11, C.orange, '#fff'); pen.text(g, '低音', W / 2 - bw / 2 - 10, y + 6, { align: 'right', size: 13, w: 700, color: C.muted }); pen.text(g, '高音', W / 2 + bw / 2 + 10, y + 6, { size: 13, w: 700, color: C.muted }); } return; }
      const ex = s ? 30 : 46; [['L', ex], ['R', W - ex]].forEach(([q, X]) => { const on = lab.p.ear === q && lab.on('ear'); WL.drawBird(g, on ? 'joy' : 'happy', X, cy + 36, on ? (s ? 66 : 86) : (s ? 48 : 60)); });
      // 前後的波長
      const L = c * P, dim = (dir, col, key) => { if (!lab.on(key)) return; const rs = rings.map(r => r.x + dir * (t - r.t) * c).filter(q => dir > 0 ? q > x + 50 && q < W - ex - 24 : q < x - 50 && q > ex + 24).sort((a, b) => dir * (a - b)); if (rs.length < 2) return; const y = cy + H * .26, [a, b] = rs; [a, b].forEach(q => pen.line(g, q, cy, q, y, 'rgba(100,110,134,.35)', 1.5, [3, 4])); pen.dim(g, Math.min(a, b), y, Math.max(a, b), y, dir > 0 ? '右邊的波長' : '左邊的波長', col, { side: 16 }); if (lab.see && lab.on('was')) { const e = a + dir * L; pen.dim(g, Math.min(a, e), y + 44, Math.max(a, e), y + 44, '車子不動時', '#5B6685', { side: 16 }); } };
      dim(1, '#B23F12', 'dimR'); dim(-1, C.blue, 'dimL');
    },
    readouts: () => { const f = v => (v === 1 ? '和原本一樣' : v.toFixed(1) + ' 倍'), h = lab.heard(); return lab.p.mode !== 'wave' ? [] : [['左邊的波長', f(+lab.lamB().toFixed(2)), C.blue, 'LL'], ['右邊的波長', f(+lab.lamF().toFixed(2)), '#C2491A', 'LR'], ['你聽到的音調', Math.abs(h - 1) < .01 ? '和原本一樣' : h > 1 ? '變高' : '變低', C.brand, 'ton']]; },
    describe: () => lab.p.mode === 'star' ? '星系光譜。' : `波源${Math.abs(lab.p.u) < .05 ? '不動' : lab.p.u > 0 ? '向右移動' : '向左移動'}，你聽到的音調${lab.heard() > 1.01 ? '變高' : lab.heard() < .99 ? '變低' : '沒有改變'}。`,
  };
  return lab;
};
