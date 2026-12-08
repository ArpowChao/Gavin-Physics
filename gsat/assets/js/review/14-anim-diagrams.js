// 會動的圖解（canvas）：取代部分靜態 SVG 圖解
//   GPAnim.has(nodeId) / GPAnim.html(nodeId) 由 07-svg-diagrams.js 的 nodeDiagramsHtml 呼叫
//   畫面渲染後自動初始化；離開畫面暫停；可拖曳時間軸；支援平板全螢幕（⛶ 由 site.js 加上）
const GPAnim = (() => {
    const C = {
        ink: '#2a2623', sub: '#6f6862', axis: '#7a736c', grid: '#ece5da', paper: '#fffdf8',
        gray: '#8e98a4', blue: '#2e74c0', red: '#e0453a', orange: '#e0771f', green: '#4f9a2a', purple: '#7b4fa6', teal: '#16968a', yellow: '#f2c94c'
    };
    const FONT = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif';
    const REG = {};

    // ---------- 繪圖小工具 ----------
    function font(ctx, px, w) { ctx.font = (w || 500) + ' ' + px + 'px ' + FONT; }
    function text(ctx, s, x, y, o) {
        o = o || {}; font(ctx, o.fs || 13, o.w || 500);
        ctx.fillStyle = o.c || C.ink; ctx.textAlign = o.al || 'center'; ctx.textBaseline = o.bl || 'middle';
        ctx.fillText(s, x, y);
    }
    function rrect(ctx, x, y, w, h, r) {
        ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
    function line(ctx, x1, y1, x2, y2, c, w, dash) {
        ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = w || 1; if (dash) ctx.setLineDash(dash);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
    }
    function arrow(ctx, x1, y1, x2, y2, c, w) {
        w = w || 2.5; const a = Math.atan2(y2 - y1, x2 - x1), L = Math.hypot(x2 - x1, y2 - y1); if (L < 2) return;
        const h = Math.min(6 + 2.2 * w, L * 0.6);
        ctx.save(); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - h * 0.8 * Math.cos(a), y2 - h * 0.8 * Math.sin(a)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - h * Math.cos(a - 0.45), y2 - h * Math.sin(a - 0.45));
        ctx.lineTo(x2 - h * Math.cos(a + 0.45), y2 - h * Math.sin(a + 0.45)); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    function dot(ctx, x, y, r, c, ring) {
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill();
        if (ring) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); } ctx.restore();
    }
    function alpha(hex, a) { const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
    // 座標軸面板：回傳 { X(v), Y(v) }
    function axes(ctx, o) {
        const { x, y, w, h, xmax, ymin, ymax, xl, yl, title, xt, yt, fs } = o;
        const L = x + 38, B = y + h - 22, R = x + w - 10, T = y + 44;
        const X = v => L + (v / xmax) * (R - L), Y = v => B - ((v - ymin) / (ymax - ymin)) * (B - T);
        ctx.save();
        rrect(ctx, x, y, w, h, 12); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#e6dfd4'; ctx.lineWidth = 1; ctx.stroke();
        (xt || []).forEach(v => { line(ctx, X(v), T, X(v), B, C.grid, 1); text(ctx, String(v), X(v), B + 10, { fs: fs - 2, c: C.sub }); });
        (yt || []).forEach(v => { line(ctx, L, Y(v), R, Y(v), C.grid, 1); text(ctx, String(v), L - 6, Y(v), { fs: fs - 2, c: C.sub, al: 'right' }); });
        arrow(ctx, L, Y(Math.max(0, ymin)), R + 4, Y(Math.max(0, ymin)), C.axis, 1.4);
        arrow(ctx, L, B, L, T - 8, C.axis, 1.4);
        text(ctx, title, x + 12, y + 13, { fs: fs, w: 800, al: 'left' });
        text(ctx, yl, L + 8, T - 10, { fs: fs - 2, c: C.sub, al: 'left' });
        text(ctx, xl, R - 2, B - 9, { fs: fs - 2, c: C.sub, al: 'right' });
        ctx.restore();
        return { X, Y, L, R, T, B };
    }
    function curve(ctx, f, t0, t1, X, Y, c, w) {
        ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = w || 3; ctx.lineJoin = ctx.lineCap = 'round';
        ctx.beginPath(); const n = 80;
        for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; i ? ctx.lineTo(X(t), Y(f(t))) : ctx.moveTo(X(t), Y(f(t))); }
        ctx.stroke(); ctx.restore();
    }

    // ---------- 執行器 ----------
    function mount(root) {
        const spec = REG[root.dataset.anim]; if (!spec || root.dataset.ready) return;
        root.dataset.ready = '1';
        const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
        const st = Object.assign({ t: 0, playing: true, visible: false, speed: 1 }, spec.state ? spec.state() : {});
        const T = spec.duration;
        // 控制列
        const bar = root.querySelector('.gp-anim-ctrl');
        bar.innerHTML = '<button type="button" class="ga-play" aria-label="播放／暫停">⏸</button>' +
            '<button type="button" class="ga-reset" aria-label="重來">↺</button>' +
            '<input type="range" class="ga-time" min="0" max="' + T + '" step="0.01" value="0" aria-label="時間">' +
            '<span class="ga-clock">t = 0.0 s</span>' + (spec.controls ? spec.controls(st) : '');
        const bPlay = bar.querySelector('.ga-play'), slider = bar.querySelector('.ga-time'), clock = bar.querySelector('.ga-clock');
        const setPlay = p => { st.playing = p; bPlay.textContent = p ? '⏸' : '▶'; };
        bPlay.onclick = () => { if (st.t >= T) st.t = 0; setPlay(!st.playing); };
        bar.querySelector('.ga-reset').onclick = () => { st.t = 0; spec.reset && spec.reset(st); setPlay(true); draw(); };
        slider.oninput = () => { st.t = +slider.value; setPlay(false); draw(); };
        if (spec.bind) spec.bind(bar, st, () => draw());
        let W = 0, H = 0;
        function size() {
            const w = Math.max(280, root.clientWidth || 600);
            const box = root.closest('.gp-stage-box');
            let h = spec.height(w);
            if (box) { const avail = box.clientHeight - bar.offsetHeight - 24; if (avail > 200) h = Math.min(Math.max(h, avail), avail); }
            const dpr = Math.min(2.5, window.devicePixelRatio || 1);
            if (w === W && h === H) return; W = w; H = h;
            cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + 'px'; cv.style.height = h + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
        }
        function draw() {
            ctx.clearRect(0, 0, W, H); ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H);
            spec.draw(ctx, W, H, st.t, st);
            slider.value = st.t; clock.textContent = 't = ' + st.t.toFixed(1) + ' s';
        }
        let last = 0, hold = 0;
        function frame(ts) {
            if (!root.isConnected) return;
            const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
            if (st.playing && st.visible) {
                if (st.t < T) { st.t = Math.min(T, st.t + dt * st.speed); if (spec.step) spec.step(st, dt * st.speed); draw(); }
                else if ((hold += dt) > 1.2) { hold = 0; st.t = 0; spec.reset && spec.reset(st); }
            }
            requestAnimationFrame(frame);
        }
        new ResizeObserver(size).observe(root);
        new IntersectionObserver(es => es.forEach(e => { st.visible = e.isIntersecting; })).observe(root);
        size(); requestAnimationFrame(frame);
        root._gpRedraw = draw;
        // 全螢幕：放大整個動畫（含控制列），不是只放大畫布
        const fs = document.createElement('button'); fs.type = 'button'; fs.className = 'gp-stage-btn ga-fs'; fs.innerHTML = '⛶<span>全螢幕</span>';
        fs.setAttribute('aria-label', '把這個動畫放大到全螢幕');
        fs.onclick = e => { e.preventDefault(); if (root.classList.contains('gp-stage')) window.GPStage && GPStage.exit(); else window.GPStage && GPStage.enter(root); };
        root.appendChild(fs);
    }
    function scan() { document.querySelectorAll('.gp-anim[data-anim]:not([data-ready])').forEach(mount); }
    new MutationObserver(() => setTimeout(scan, 0)).observe(document.documentElement, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', scan);

    return {
        C, text, rrect, line, arrow, dot, alpha, axes, curve, font,
        define(id, spec) { REG[id] = spec; },
        has(id) { return !!REG[id]; },
        html(id) {
            const s = REG[id];
            return '<div class="formula-card gp-anim-card" style="grid-column:1/-1"><div class="formula-card-title">🎬 ' + s.title + '</div>' +
                '<div class="gp-anim" data-anim="' + id + '"><canvas data-gp-nostage role="img" aria-label="' + s.title + '"></canvas><div class="gp-anim-ctrl"></div></div>' +
                '<div class="formula-desc">' + s.cap + '</div></div>';
        },
    };
})();

// ===================================================================
// 必修 3-1：三種運動 × 三種圖形（頻閃軌跡＋x–t、v–t、a–t 同步畫出）
// ===================================================================
GPAnim.define('N03', (() => {
    const { C, text, rrect, line, arrow, dot, alpha, axes, curve } = GPAnim;
    const T = 4, XMAX = 7.5;
    const M = [
        { k: 'rest', name: '靜止', c: C.gray, x: t => 2, v: t => 0, a: t => 0 },
        { k: 'uni', name: '等速', c: C.blue, x: t => 0.5 + 1.5 * t, v: t => 1.5, a: t => 0 },
        { k: 'acc', name: '等加速', c: C.red, x: t => 0.5 + 0.4 * t * t, v: t => 0.8 * t, a: t => 0.8 },
    ];
    function cart(ctx, x, y, c, ghost) {
        ctx.save(); ctx.globalAlpha = ghost ? 0.22 : 1;
        rrect(ctx, x - 17, y - 20, 34, 16, 5); ctx.fillStyle = c; ctx.fill();
        dot(ctx, x - 9, y - 3, 4, '#3a3532'); dot(ctx, x + 9, y - 3, 4, '#3a3532');
        ctx.restore();
    }
    return {
        title: '三種運動 × 三種圖形：一邊跑、一邊畫',
        cap: '• 先看<b>頻閃</b>：間隔相等是等速；間隔越來越大是加速<br>• x–t 圖<b>斜率</b> ＝ 速度：等速是斜直線，等加速越來越陡<br>• v–t 圖<b>斜率</b> ＝ 加速度、<b>面積</b> ＝ 位移（看塗色區塊）<br>• 拖曳時間軸可以停在任一瞬間，對照車子位置和三張圖上的點<br>• 讀圖第一步：先看縱軸是 x、v 還是 a，再談斜率與面積',
        duration: T,
        state: () => ({ show: { rest: true, uni: true, acc: true } }),
        controls: () => M.map(m => '<label class="ga-chip" style="--c:' + m.c + '"><input type="checkbox" data-k="' + m.k + '" checked>' + m.name + '</label>').join(''),
        bind(bar, st, redraw) { bar.querySelectorAll('input[data-k]').forEach(i => i.onchange = () => { st.show[i.dataset.k] = i.checked; redraw(); }); },
        height: w => w < 620 ? 200 + 3 * 175 : 200 + Math.min(260, Math.max(200, w * 0.27)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5;
            const ms = M.filter(m => st.show[m.k]);
            // ---- 上：跑道與頻閃 ----
            const Lx = 74, Rx = W - 22, laneH = 50, top = 22;
            const PX = x => Lx + (x / XMAX) * (Rx - Lx);
            M.forEach((m, i) => {
                const y = top + 30 + i * laneH, on = st.show[m.k];
                ctx.save(); ctx.globalAlpha = on ? 1 : 0.25;
                rrect(ctx, 8, y - 23, 56, 24, 12); ctx.fillStyle = m.c; ctx.fill();
                text(ctx, m.name, 36, y - 11, { fs: fs - 1, w: 800, c: '#fff' });
                line(ctx, Lx, y, Rx, y, '#cfc6b9', 2);
                if (on) {
                    for (let k = 0; k * 0.5 <= t + 1e-9; k++) {            // 每 0.5 s 一張「頻閃」殘影
                        const gx = PX(m.x(k * 0.5));
                        cart(ctx, gx, y, m.c, true); dot(ctx, gx, y + 6, 2.6, m.c);
                    }
                    const px = PX(m.x(t)); cart(ctx, px, y, m.c, false);
                    const v = m.v(t); if (v > 0.01) { arrow(ctx, px + 20, y - 12, px + 20 + v * 18, y - 12, m.c, 2.6); text(ctx, 'v', px + 26 + v * 18, y - 22, { fs: fs - 1, w: 700, c: m.c, al: 'left' }); }
                }
                ctx.restore();
            });
            const ry = top + 30 + 2 * laneH + 16;
            for (let x = 0; x <= 7; x++) { line(ctx, PX(x), ry - 4, PX(x), ry + 2, C.axis, 1); text(ctx, x + ' m', PX(x), ry + 11, { fs: fs - 3, c: C.sub }); }
            text(ctx, W < 620 ? '淡色＝每 0.5 s 的位置（頻閃）' : '淡色是每 0.5 s 拍一次的位置（頻閃）：間隔相等＝等速，間隔越來越大＝加速', Lx, top + 2, { fs: fs - 2, c: C.sub, al: 'left' });
            // ---- 下：三張圖 ----
            const gy = 200, gap = 12;
            const panes = [
                { title: 'x–t 圖', yl: 'x (m)', ymin: 0, ymax: 7.5, yt: [0, 2, 4, 6], f: 'x', note: '斜率 ＝ 速度' },
                { title: 'v–t 圖', yl: 'v (m/s)', ymin: 0, ymax: 3.6, yt: [0, 1, 2, 3], f: 'v', note: '斜率 ＝ 加速度；面積 ＝ 位移' },
                { title: 'a–t 圖', yl: 'a (m/s²)', ymin: 0, ymax: 1.2, yt: [0, 0.4, 0.8], f: 'a', note: '面積 ＝ 速度變化' },
            ];
            const stacked = W < 620;
            const pw = stacked ? W - 16 : (W - 16 - 2 * gap) / 3, ph = stacked ? 163 : H - gy - 8;
            panes.forEach((p, i) => {
                const x = 8 + (stacked ? 0 : i * (pw + gap)), y = gy + (stacked ? i * (ph + gap) : 0);
                const A = axes(ctx, { x, y, w: pw, h: ph, xmax: T, ymin: p.ymin, ymax: p.ymax, xl: 't (s)', yl: p.yl, title: p.title, xt: [0, 1, 2, 3, 4], yt: p.yt, fs });
                text(ctx, p.note, x + pw - 10, y + 13, { fs: fs - 2.5, c: C.sub, al: 'right' });
                if (p.f === 'v') ms.forEach(m => {                 // v–t 面積＝位移
                    ctx.save(); ctx.beginPath(); ctx.moveTo(A.X(0), A.Y(0));
                    for (let i2 = 0; i2 <= 40; i2++) { const tt = t * i2 / 40; ctx.lineTo(A.X(tt), A.Y(m.v(tt))); }
                    ctx.lineTo(A.X(t), A.Y(0)); ctx.closePath(); ctx.fillStyle = alpha(m.c, 0.12); ctx.fill(); ctx.restore();
                });
                ms.forEach(m => {
                    const off = m.k === 'rest' && p.f !== 'x' ? 0 : 0;
                    curve(ctx, tt => m[p.f](tt) + off, 0, t, A.X, A.Y, m.c, 3.2);
                    dot(ctx, A.X(t), A.Y(m[p.f](t)), 5, m.c, true);
                });
                line(ctx, A.X(t), A.T, A.X(t), A.B, alpha(C.ink, 0.35), 1.2, [4, 4]);
            });
        },
    };
})());

// ===================================================================
// 必修 5-1・5-3：力學能守恆（滑板場來回滾＋能量長條；可加摩擦）
// ===================================================================
GPAnim.define('N09', (() => {
    const { C, text, rrect, line, arrow, dot, alpha } = GPAnim;
    const T = 12, w0 = 2 * Math.PI / 3.2;
    const amp = (t, fr) => fr ? Math.exp(-0.13 * t) : 1;          // 擺幅（以軌道半寬為 1）
    return {
        title: '力學能守恆：位能 ⇄ 動能（打開摩擦看看少了什麼）',
        cap: '• 球在最高點：位能最大、動能 0；最低點：動能最大<br>• 沒有摩擦時，<b>位能＋動能</b>的總高度（虛線）始終不變 ⇒ 力學能守恆<br>• 打開摩擦：每來回一次都爬不回原高度，少掉的力學能變成<b>熱能</b>，但總能量仍守恆<br>• 學測只考定性判斷：哪個力作功、力學能會不會變',
        duration: T,
        state: () => ({ fr: false }),
        controls: () => '<label class="ga-chip" style="--c:' + C.orange + '"><input type="checkbox" data-k="fr">有摩擦</label>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="fr"]').onchange = e => { st.fr = e.target.checked; st.t = 0; redraw(); }; },
        height: w => w < 620 ? 470 : 330,
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620;
            const tw = stacked ? W - 16 : W * 0.62, th = stacked ? 250 : H - 16;
            const cx = 8 + tw / 2, half = tw / 2 - 40, base = 8 + th - 40, Hh = th - 90;
            const Y = u => base - Hh * u * u;                    // 軌道：拋物線，u ∈ [-1, 1]
            // 軌道
            ctx.save(); ctx.beginPath();
            for (let i = 0; i <= 80; i++) { const u = -1.08 + 2.16 * i / 80; const px = cx + u * half, py = Y(u); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
            ctx.lineTo(cx + 1.08 * half, base + 22); ctx.lineTo(cx - 1.08 * half, base + 22); ctx.closePath();
            const g = ctx.createLinearGradient(0, base - Hh, 0, base + 22); g.addColorStop(0, '#f3e7d3'); g.addColorStop(1, '#e6d3b5');
            ctx.fillStyle = g; ctx.fill(); ctx.restore();
            ctx.save(); ctx.strokeStyle = '#9b8466'; ctx.lineWidth = 3; ctx.beginPath();
            for (let i = 0; i <= 80; i++) { const u = -1.08 + 2.16 * i / 80; i ? ctx.lineTo(cx + u * half, Y(u)) : ctx.moveTo(cx + u * half, Y(u)); }
            ctx.stroke(); ctx.restore();
            line(ctx, cx - half - 20, Y(1), cx + half + 20, Y(1), alpha(C.blue, 0.5), 1.2, [6, 5]);
            text(ctx, '起始高度', cx + half + 18, Y(1) - 10, { fs: fs - 2, c: C.blue, al: 'right' });
            line(ctx, cx - half - 20, base, cx + half + 20, base, alpha(C.ink, 0.25), 1, [3, 4]);
            text(ctx, '最低點（位能 0）', cx, base + 12, { fs: fs - 2.5, c: C.sub });
            // 球
            const A = amp(t, st.fr), u = -A * Math.cos(w0 * t), du = A * w0 * Math.sin(w0 * t);
            const E = A * A, Ep = u * u, Ek = Math.max(0, E - Ep), Q = 1 - E;
            const bx = cx + u * half, by = Y(u);
            const m = 2 * Hh * u / half, len = Math.hypot(1, m);              // 螢幕座標下軌道斜率 dy/dx = -m
            const nX = -m / len, nY = -1 / len;                               // 指向碗內（上方）的法向量
            const r = 13, pxb = bx + nX * r, pyb = by + nY * r;
            const dir = Math.sign(du) || 1, tX = dir / len, tY = -dir * m / len;
            dot(ctx, pxb, pyb, r, C.orange, true);
            if (Ek > 0.003) arrow(ctx, pxb, pyb, pxb + tX * Math.sqrt(Ek) * 70, pyb + tY * Math.sqrt(Ek) * 70, C.red, 3);
            line(ctx, pxb, pyb, pxb, base, alpha(C.blue, 0.55), 2, [2, 4]);
            text(ctx, 'h', pxb + 9, (pyb + base) / 2, { fs: fs - 1, w: 700, c: C.blue, al: 'left' });
            // 能量長條
            const bx0 = stacked ? 30 : 8 + tw + 26, by0 = stacked ? 8 + th + 30 : 40, bw = stacked ? W - 60 : W - bx0 - 56, bh = stacked ? H - th - 60 : H - 80;
            const bars = [['位能', Ep, C.blue], ['動能', Ek, C.red], ['熱能', Q, C.orange]];
            const colW = bw / 3.4, maxH = bh - 40;
            text(ctx, '能量（起始力學能 = 100%）', bx0, by0 - 14, { fs: fs - 1, w: 800, al: 'left' });
            const top = by0 + 18, bot = top + maxH;
            line(ctx, bx0, top, bx0 + bw, top, alpha(C.ink, 0.45), 1.4, [6, 5]);
            text(ctx, '總能量', bx0 + 4, top - 9, { fs: fs - 2.5, c: C.sub, al: 'left' });
            bars.forEach(([n, v, c], i) => {
                const x = bx0 + 8 + i * colW * 1.12, h = Math.max(0, v) * maxH;
                rrect(ctx, x, top, colW, maxH, 8); ctx.fillStyle = alpha(c, 0.08); ctx.fill();
                if (h > 1) { rrect(ctx, x, bot - h, colW, h, 8); ctx.fillStyle = c; ctx.fill(); }
                text(ctx, n, x + colW / 2, bot + 13, { fs: fs - 1, w: 800, c });
                text(ctx, Math.round(v * 100) + '%', x + colW / 2, bot - h - 11, { fs: fs - 1.5, w: 700, c: C.ink });
            });
            text(ctx, st.fr ? '力學能 ＝ 位能＋動能 = ' + Math.round(E * 100) + '%（逐漸減少）' : '力學能 ＝ 位能＋動能 = 100%（守恆）', bx0, bot + 32, { fs: fs - 1.5, c: st.fr ? C.orange : C.blue, w: 700, al: 'left' });
        },
    };
})());

// ===================================================================
// 必修 3-3：克卜勒第二定律（相同時間掃過相同面積）
// ===================================================================
GPAnim.define('N07', (() => {
    const { C, text, line, arrow, dot, alpha } = GPAnim;
    const P = 10, N = 10;                                           // 週期 10 s，每 1 s 一塊扇形
    const solve = (M, e) => { let E = M; for (let i = 0; i < 12; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); return E; };
    const cols = [C.blue, C.orange];
    return {
        title: '克卜勒第二定律：相同時間，掃過相同面積',
        cap: '• 每塊色塊都是行星走 1 秒掃過的面積——大小都一樣<br>• 靠近太陽（近日點）時色塊又短又胖 ⇒ 走得快；遠日點又細又長 ⇒ 走得慢<br>• 拉動「扁平程度」：越扁，近日點和遠日點的速率差越大<br>• 太陽在橢圓的一個<b>焦點</b>上，不在正中心（第一定律）',
        duration: P,
        state: () => ({ e: 0.55 }),
        controls: st => '<label class="ga-range">扁平程度 <input type="range" data-k="e" min="0.1" max="0.75" step="0.05" value="' + st.e + '"></label>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="e"]').oninput = e => { st.e = +e.target.value; redraw(); }; },
        height: w => Math.max(300, Math.min(420, w * 0.5)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, e = st.e;
            const a = Math.min(W * 0.36, (H - 70) / 2 / Math.sqrt(1 - e * e)), b = a * Math.sqrt(1 - e * e);
            const cx = W * 0.45, cy = H / 2 + 10, fx = cx + a * e;          // 太陽在右焦點
            const p = tt => { const E = solve(2 * Math.PI * tt / P, e); return [cx + a * Math.cos(E), cy - b * Math.sin(E)]; };
            ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, a, b, 0, 0, 7); ctx.strokeStyle = '#c9bfb1'; ctx.lineWidth = 2; ctx.setLineDash([2, 5]); ctx.stroke(); ctx.restore();
            // 已完成的扇形
            const done = Math.floor(t / (P / N) + 1e-9);
            for (let k = 0; k <= Math.min(done, N - 1); k++) {
                const t0 = k * P / N, t1 = Math.min(t, (k + 1) * P / N); if (t1 <= t0) continue;
                ctx.save(); ctx.beginPath(); ctx.moveTo(fx, cy);
                for (let i = 0; i <= 30; i++) { const q = p(t0 + (t1 - t0) * i / 30); ctx.lineTo(q[0], q[1]); }
                ctx.closePath(); ctx.fillStyle = alpha(cols[k % 2], k === done ? 0.32 : 0.2); ctx.fill();
                ctx.strokeStyle = alpha(cols[k % 2], 0.7); ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
            }
            // 太陽
            const sg = ctx.createRadialGradient(fx, cy, 2, fx, cy, 22); sg.addColorStop(0, '#fff3b0'); sg.addColorStop(0.5, C.yellow); sg.addColorStop(1, alpha(C.orange, 0));
            ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(fx, cy, 22, 0, 7); ctx.fill(); dot(ctx, fx, cy, 10, C.orange);
            text(ctx, '太陽', fx, cy + 26, { fs: fs - 1, w: 800, c: C.orange });
            // 行星與速度
            const q = p(t), q2 = p(t + 0.02), vx = (q2[0] - q[0]) / 0.02, vy = (q2[1] - q[1]) / 0.02, sp = Math.hypot(vx, vy);
            const vmax = 2 * Math.PI * a / P * Math.sqrt((1 + e) / (1 - e));
            line(ctx, fx, cy, q[0], q[1], alpha(C.ink, 0.5), 1.4);
            arrow(ctx, q[0], q[1], q[0] + vx * 0.28, q[1] + vy * 0.28, C.red, 3);
            dot(ctx, q[0], q[1], 9, C.blue, true);
            text(ctx, '近日點', cx + a + 6, cy - 14, { fs: fs - 1.5, c: C.sub, al: 'left' });
            text(ctx, '遠日點', cx - a - 6, cy - 14, { fs: fs - 1.5, c: C.sub, al: 'right' });
            // 速率表
            const gx = W - 30, gy0 = 84, gh = H - 130;
            text(ctx, '速率', gx, gy0 - 16, { fs: fs - 1, w: 800, c: C.red });
            ctx.fillStyle = alpha(C.red, 0.1); ctx.fillRect(gx - 9, gy0, 18, gh);
            const hh = gh * Math.min(1, sp / vmax); ctx.fillStyle = C.red; ctx.fillRect(gx - 9, gy0 + gh - hh, 18, hh);
            text(ctx, '快', gx - 16, gy0 + 6, { fs: fs - 2, c: C.sub, al: 'right' }); text(ctx, '慢', gx - 16, gy0 + gh - 4, { fs: fs - 2, c: C.sub, al: 'right' });
            text(ctx, '每 1 秒換一個顏色：' + Math.min(done + 1, N) + ' / ' + N + ' 塊，面積都相同', 14, 18, { fs: fs - 1, w: 700, c: C.ink, al: 'left' });
        },
    };
})());

// ===================================================================
// 必修 4-4（波動基本概念）：波形前進、介質只在原地振動；橫波 vs 縱波
// ===================================================================
GPAnim.define('N14', (() => {
    const { C, text, line, arrow, dot, alpha, rrect } = GPAnim;
    const T = 8, v = 1.6;                                            // 波速由介質決定：固定
    return {
        title: '波在傳什麼？波形往前跑，介質只在原地振動',
        cap: '• 盯著<b>紅色質點</b>：它只上下（或前後）來回，不會跟著波往前走<br>• 波傳的是<b>能量與波形</b>；波峰（▼）一直往右跑<br>• 改「頻率」：同一條繩（介質不變）波速不變，所以 f 變大 ⇒ 波長 λ 變短（v ＝ fλ）<br>• 下排是<b>縱波</b>（如聲波）：振動方向與前進方向平行，形成疏密相間',
        duration: T,
        state: () => ({ f: 0.8 }),
        controls: st => '<label class="ga-range">頻率 f <input type="range" data-k="f" min="0.4" max="1.6" step="0.1" value="' + st.f + '"></label>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="f"]').oninput = e => { st.f = +e.target.value; redraw(); }; },
        height: w => w < 620 ? 380 : 360,
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, L = 24, R = W - 24, span = R - L, unit = span / 8;      // 8 公尺
            const lam = v / st.f, k = 2 * Math.PI / lam, w = 2 * Math.PI * st.f, A = 34;
            const y1 = 112, y2 = H - 70;
            const phase = x => k * x - w * t;
            const front = v * t;                                    // 波由左端出發，波前位置
            const disp = x => x <= front ? Math.sin(-phase(x)) : 0;
            text(ctx, '橫波（繩波）', L, 22, { fs, w: 800, al: 'left' });
            text(ctx, 'v ＝ ' + v.toFixed(1) + ' m/s（介質決定）　f ＝ ' + st.f.toFixed(1) + ' Hz　λ ＝ v / f ＝ ' + lam.toFixed(2) + ' m', L + 120, 22, { fs: fs - 1.5, c: C.sub, al: 'left' });
            line(ctx, L, y1, R, y1, alpha(C.ink, 0.18), 1, [4, 5]);
            // 繩子
            ctx.save(); ctx.strokeStyle = C.blue; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.beginPath();
            for (let i = 0; i <= 240; i++) { const x = 8 * i / 240; const py = y1 - A * disp(x); i ? ctx.lineTo(L + x * unit, py) : ctx.moveTo(L + x * unit, py); }
            ctx.stroke(); ctx.restore();
            for (let x = 0; x <= 8; x += 0.5) dot(ctx, L + x * unit, y1 - A * disp(x), 3.2, alpha(C.blue, 0.65));
            // 標記質點
            const mx = 2.5; const my = y1 - A * disp(mx);
            line(ctx, L + mx * unit, y1 - A - 6, L + mx * unit, y1 + A + 6, alpha(C.red, 0.35), 1.2, [3, 3]);
            dot(ctx, L + mx * unit, my, 7, C.red, true);
            text(ctx, '質點只上下動', L + mx * unit + 12, y1 + A + 16, { fs: fs - 2, c: C.red, w: 700, al: 'left' });
            // 波峰標記：追蹤最前面的一個波峰
            for (let n = -20; n < 20; n++) {
                const xc = (w * t - Math.PI / 2 - 2 * Math.PI * n) / k;  // sin(wt - kx) = 1
                if (xc > 0 && xc <= Math.min(8, front) - 0.05) { text(ctx, '▼', L + xc * unit, y1 - A - 14, { fs: fs - 2, c: C.orange }); }
            }
            // 一個波長的標尺
            const c0 = (w * t - Math.PI / 2) / k % lam; let xa = c0; while (xa < 0.3) xa += lam;
            if (xa + lam < Math.min(8, front)) {
                const ya = y1 + A + 34; arrow(ctx, L + xa * unit + 4, ya, L + (xa + lam) * unit, ya, C.ink, 1.6); arrow(ctx, L + (xa + lam) * unit - 4, ya, L + xa * unit, ya, C.ink, 1.6);
                text(ctx, 'λ', L + (xa + lam / 2) * unit, ya - 10, { fs, w: 800 });
            }
            arrow(ctx, R - 110, y1 + A + 34, R - 20, y1 + A + 34, C.green, 2.6); text(ctx, '波前進', R - 65, y1 + A + 20, { fs: fs - 2, c: C.green, w: 700 });
            // 縱波
            text(ctx, '縱波（聲波、彈簧疏密波）', L, y2 - 58, { fs, w: 800, al: 'left' });
            rrect(ctx, L - 6, y2 - 36, span + 12, 72, 12); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#ebe3d7'; ctx.stroke();
            const dx = 0.9 * (lam / 2 / Math.PI) * 0.9;
            for (let i = 0; i <= 64; i++) {
                const x0 = 8 * i / 64, xx = x0 + Math.min(0.22, dx) * disp(x0) * -1;
                const isM = i === 20;
                ctx.save(); ctx.strokeStyle = isM ? C.red : alpha(C.purple, 0.75); ctx.lineWidth = isM ? 3 : 2;
                ctx.beginPath(); ctx.moveTo(L + xx * unit, y2 - 26); ctx.lineTo(L + xx * unit, y2 + 26); ctx.stroke(); ctx.restore();
            }
            text(ctx, '紅線只前後來回、不前進', L + 2.5 * unit + 10, y2 + 48, { fs: fs - 2, c: C.red, w: 700, al: 'left' });
        },
    };
})());

// ===================================================================
// 必修 4-5：都卜勒效應（移動波源的波前；定性）
// ===================================================================
GPAnim.define('N15', (() => {
    const { C, text, line, arrow, dot, alpha } = GPAnim;
    const T = 9, v = 1, per = 0.6;                                  // 波速 1（相對單位），每 0.6 s 發一個波前
    return {
        title: '都卜勒效應：波源一邊跑、一邊發波',
        cap: '• 每個圓是波源在不同時刻發出的波前，發出後以同樣的波速向外擴張（波速由介質決定）<br>• 波源<b>前方</b>波前被擠密：波長變短 ⇒ 前方觀察者聽到的<b>頻率變高</b><br>• 波源<b>後方</b>波前被拉開：波長變長 ⇒ 頻率變低<br>• 把「波源速率」拉到 0：前後波前間距一樣，就沒有都卜勒效應<br>• 必修只考定性：接近 ⇒ 頻率變高（光：藍移）；遠離 ⇒ 頻率變低（紅移）',
        duration: T,
        state: () => ({ s: 0.5 }),
        controls: st => '<label class="ga-range">波源速率 <input type="range" data-k="s" min="0" max="0.8" step="0.05" value="' + st.s + '"></label>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="s"]').oninput = e => { st.s = +e.target.value; st.t = 0; redraw(); }; },
        height: w => Math.max(300, Math.min(400, w * 0.48)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, cy = H / 2 + 8, sc = Math.min(W, 900) / 9.5;
            const x0 = W / 2 - st.s * T / 2 * sc;                       // 讓波源跑在畫面中段
            const srcX = tt => x0 + st.s * tt * sc;
            ctx.save(); ctx.beginPath(); ctx.rect(0, 30, W, H - 30); ctx.clip();
            for (let k = 0; k * per <= t; k++) {
                const te = k * per, r = v * (t - te) * sc; if (r <= 0.5) continue;
                ctx.beginPath(); ctx.arc(srcX(te), cy, r, 0, 7);
                ctx.strokeStyle = alpha(C.blue, Math.max(0.15, 0.85 - r / (W * 0.9))); ctx.lineWidth = 2.2; ctx.stroke();
            }
            ctx.restore();
            const sx = srcX(t);
            dot(ctx, sx, cy, 10, C.red, true);
            if (st.s > 0) arrow(ctx, sx + 14, cy, sx + 14 + st.s * 90, cy, C.red, 3);
            text(ctx, '波源', sx, cy + 24, { fs: fs - 1, w: 800, c: C.red });
            // 觀察者
            const obs = [[W - 34, '前方觀察者'], [34, '後方觀察者']];
            const lamF = (v - st.s) * per, lamB = (v + st.s) * per;
            obs.forEach(([ox, n], i) => {
                dot(ctx, ox, cy, 9, C.green, true);
                text(ctx, n, ox, cy - 22, { fs: fs - 1.5, w: 800, c: C.green });
                const r = i === 0 ? lamF / (v * per) : lamB / (v * per);
                const tag = st.s < 0.02 ? '頻率不變' : i === 0 ? '波長變短 ⇒ 頻率變高' : '波長變長 ⇒ 頻率變低';
                text(ctx, tag, ox + (i === 0 ? -0 : 0), cy + 26, { fs: fs - 2, w: 700, c: i === 0 ? C.blue : C.red, al: i === 0 ? 'right' : 'left' });
                text(ctx, '波前間距 × ' + r.toFixed(2), ox, cy + 44, { fs: fs - 2.5, c: C.sub, al: i === 0 ? 'right' : 'left' });
            });
            text(ctx, '波速固定（介質決定）；只有波源在動', 14, 18, { fs: fs - 1, w: 700, al: 'left' });
        },
    };
})());
