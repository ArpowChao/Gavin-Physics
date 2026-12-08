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
        // 用動畫取代 07-svg-diagrams.js 裡同名的靜態圖解函式；extra 為要接在後面的其他圖
        replace(fn, id, extra) { window[fn] = () => GPAnim.html(id) + (extra ? extra() : ''); },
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

// ---------- 以動畫取代靜態圖 ----------
GPAnim.replace('diagN03', 'N03');
GPAnim.replace('diagN09', 'N09');
GPAnim.replace('diagN07', 'N07', () => diagN07_retrograde());
GPAnim.replace('diagN14', 'N14');
GPAnim.replace('diagN15', 'N15');

// ===================================================================
// 共用：粒子盒（三態、熱平衡、氣體分子）
// ===================================================================
GPAnim.particles = function (n, seed) {
    let s = seed || 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    return Array.from({ length: n }, () => ({ x: rnd(), y: rnd(), a: rnd() * 6.283, r: rnd() }));
};

// ===================================================================
// 必修 3-2：起重機吊物三階段（加速上升、等速、減速）—— 繩張力 vs 重力
// ===================================================================
GPAnim.define('N04', (() => {
    const { C, text, rrect, line, arrow, dot, alpha, axes, curve } = GPAnim;
    const T = 9;   // 0–3 s 加速、3–6 s 等速、6–9 s 減速
    const acc = t => t < 3 ? 0.4 : t < 6 ? 0 : -0.4;
    const vel = t => t < 3 ? 0.4 * t : t < 6 ? 1.2 : Math.max(0, 1.2 - 0.4 * (t - 6));
    const pos = t => t < 3 ? 0.2 * t * t : t < 6 ? 1.8 + 1.2 * (t - 3) : 5.4 + 1.2 * (t - 6) - 0.2 * (t - 6) * (t - 6);
    const phase = t => t < 3 ? ['加速上升', 'T ＞ mg', C.red] : t < 6 ? ['等速上升', 'T ＝ mg', C.blue] : ['減速上升', 'T ＜ mg', C.green];
    return {
        title: '起重機吊物：拉力 T 和重力 mg 誰大？',
        cap: '• 看<b>加速度</b>（不是看速度）決定合力方向：a 向上 ⇒ T ＞ mg；a ＝ 0 ⇒ T ＝ mg；a 向下 ⇒ T ＜ mg<br>• 等速上升時 T 剛好等於 mg——「在往上動」不代表「往上的力比較大」<br>• 減速上升：物體還在往上走，但合力已經向下<br>• 右邊 v–t 圖的斜率就是加速度',
        duration: T,
        height: w => w < 620 ? 560 : 360,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620;
            const sw = stacked ? W : W * 0.5, sh = stacked ? 300 : H;
            // 起重機
            const baseY = sh - 30, topY = 34, hx = sw * 0.5;
            line(ctx, 20, baseY, sw - 20, baseY, '#b9ab97', 3);
            ctx.fillStyle = '#f2c94c'; ctx.fillRect(hx - 90, topY - 10, 150, 12); ctx.fillRect(hx - 96, topY - 10, 12, baseY - topY + 10);
            const ty = baseY - 36 - pos(t) / 9 * (baseY - topY - 90);
            line(ctx, hx, topY + 2, hx, ty - 18, '#555', 2);
            rrect(ctx, hx - 26, ty - 18, 52, 36, 6); ctx.fillStyle = '#c49a6c'; ctx.fill(); ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 2; ctx.stroke();
            text(ctx, 'm', hx, ty, { fs, w: 800, c: '#fff' });
            const [pn, rel, col] = phase(t), Tlen = 46 * (1 + acc(t) / 0.9), G = 46;
            arrow(ctx, hx + 36, ty, hx + 36, ty - Tlen, col, 4); text(ctx, 'T', hx + 46, ty - Tlen + 6, { fs, w: 800, c: col, al: 'left' });
            arrow(ctx, hx + 36, ty + 2, hx + 36, ty + G, C.ink, 4); text(ctx, 'mg', hx + 46, ty + G - 4, { fs, w: 800, c: C.ink, al: 'left' });
            const lx = sw - 168;
            rrect(ctx, lx, 70, 150, 54, 12); ctx.fillStyle = alpha(col, 0.12); ctx.fill();
            text(ctx, pn, lx + 75, 88, { fs: fs + 1, w: 900, c: col }); text(ctx, rel, lx + 75, 110, { fs, w: 800, c: C.ink });
            // v–t 圖
            const gx = stacked ? 8 : sw + 8, gy = stacked ? sh + 10 : 10, gw = stacked ? W - 16 : W - sw - 16, gh = stacked ? H - sh - 20 : H - 20;
            const A = axes(ctx, { x: gx, y: gy, w: gw, h: gh, xmax: T, ymin: 0, ymax: 1.5, xl: 't (s)', yl: 'v（向上）', title: 'v–t 圖', xt: [0, 3, 6, 9], yt: [0, 0.6, 1.2], fs });
            [[0, 3, C.red], [3, 6, C.blue], [6, 9, C.green]].forEach(([a, b, c]) => { ctx.fillStyle = alpha(c, 0.06); ctx.fillRect(A.X(a), A.T, A.X(b) - A.X(a), A.B - A.T); });
            curve(ctx, vel, 0, t, A.X, A.Y, col, 3.2); dot(ctx, A.X(t), A.Y(vel(t)), 5, col, true);
            text(ctx, '斜率 ＞ 0', A.X(1.5), A.T + 10, { fs: fs - 2.5, c: C.red, w: 700 });
            text(ctx, '斜率 ＝ 0', A.X(4.5), A.T + 10, { fs: fs - 2.5, c: C.blue, w: 700 });
            text(ctx, '斜率 ＜ 0', A.X(7.5), A.T + 10, { fs: fs - 2.5, c: C.green, w: 700 });
        },
    };
})());

// ===================================================================
// 必修 3-2：伽利略斜面思想實驗（右側斜面越平，球滾得越遠）
// ===================================================================
GPAnim.define('Galileo', (() => {
    const { C, text, line, dot, alpha } = GPAnim;
    const T = 6;
    return {
        title: '伽利略斜面：沒有摩擦時，球會回到同樣高度',
        cap: '• 左邊斜面放手，球滾到右邊斜面會回到<b>原來的高度</b>（虛線）<br>• 右邊斜面越平，球要滾越遠才能回到同高度<br>• 右邊放平：球永遠到不了原高度 ⇒ 會一直等速走下去<br>• 結論：<b>不需要力來維持運動</b>，運動狀態改變才需要力（慣性）',
        duration: T,
        state: () => ({ ang: 30 }),
        controls: st => '<label class="ga-range">右側斜面角度 <input type="range" data-k="a" min="0" max="45" step="5" value="' + st.ang + '"></label><span class="ga-note"></span>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="a"]').oninput = e => { st.ang = +e.target.value; st.t = 0; redraw(); }; },
        height: w => Math.max(260, Math.min(330, w * 0.4)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, base = H - 50, h0 = Math.min(150, H - 110), x0 = 30, xb = W * 0.3;
            const th = st.ang * Math.PI / 180, L1 = Math.hypot(xb - x0, h0);
            // 軌道
            ctx.save(); ctx.strokeStyle = '#9b8466'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, base - h0); ctx.lineTo(xb, base);
            const run = st.ang > 0 ? h0 / Math.tan(th) : W;  const xe = Math.min(W - 20, xb + run * (st.ang > 0 ? 1.15 : 1));
            ctx.lineTo(st.ang > 0 ? Math.min(xe, xb + (h0 + 20) / Math.tan(th)) : W - 10, st.ang > 0 ? base - Math.min(xe - xb, (h0 + 20) / Math.tan(th)) * Math.tan(th) : base); ctx.stroke(); ctx.restore();
            line(ctx, 10, base - h0, W - 10, base - h0, alpha(C.blue, 0.55), 1.4, [6, 5]); text(ctx, '起始高度', W - 14, base - h0 - 10, { fs: fs - 2, c: C.blue, al: 'right' });
            // 運動：沿路徑等效（能量守恆：每點速率由高度決定）
            const g = 260;                                          // 畫面單位的重力
            const a1 = g * h0 / L1, t1 = Math.sqrt(2 * L1 / a1), v1 = a1 * t1;
            let x, y;
            if (t * 1.3 < t1) { const tt = t * 1.3, s = 0.5 * a1 * tt * tt; x = x0 + s * (xb - x0) / L1; y = base - h0 + s * h0 / L1; }
            else {
                const tt = t * 1.3 - t1;
                if (st.ang === 0) { x = xb + v1 * tt; y = base; }
                else { const a2 = g * Math.sin(th), tu = v1 / a2, tc = Math.min(tt, tu), s = v1 * tc - 0.5 * a2 * tc * tc; x = xb + s * Math.cos(th); y = base - s * Math.sin(th); }
            }
            if (x > W + 20) x = W + 20;
            dot(ctx, x, y - 11, 11, C.orange, true);
            text(ctx, st.ang === 0 ? '右側放平：永遠到不了原高度 ⇒ 一直走下去' : '右側 ' + st.ang + '°：滾到原高度才停', 14, 20, { fs: fs - 0.5, w: 800, al: 'left', c: st.ang === 0 ? C.red : C.ink });
        },
    };
})());

// ===================================================================
// 必修 3-2：摩擦力隨推力變化（靜摩擦 → 最大靜摩擦 → 動摩擦）
// ===================================================================
GPAnim.define('N05', (() => {
    const { C, text, rrect, line, arrow, dot, alpha, axes } = GPAnim;
    const T = 8, fsMax = 6, fk = 4.5;                       // 推力 F 由 0 增加到 10 N
    const F = t => Math.min(10, t * 10 / 6.5);
    const fric = Fv => Fv <= fsMax ? Fv : fk;
    return {
        title: '摩擦力 f 跟著推力 F 怎麼變？',
        cap: '• 推不動時是<b>靜摩擦力</b>：推多大、摩擦就多大（f ＝ F），方向相反<br>• 推力超過<b>最大靜摩擦力</b>的瞬間，箱子開始滑動<br>• 滑動後是<b>動摩擦力</b>：大小固定，而且比最大靜摩擦力小（所以「推動之後比較省力」）<br>• 右圖是 f–F 圖：先沿 45° 斜線上升，到頂後掉下來變水平',
        duration: T,
        height: w => w < 620 ? 540 : 330,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, sw = stacked ? W : W * 0.5, sh = stacked ? 260 : H;
            const Fv = F(t), f = fric(Fv), moving = Fv > fsMax;
            let tStart = 6.5 * fsMax / 10, xs = 0; if (t > tStart) { const tt = t - tStart; xs = 0.5 * 0.9 * (Fv - fk) * tt * tt * 6; }
            const floor = sh - 60, bx = Math.min(sw - 60, 150 + xs);
            ctx.fillStyle = '#efe4d2'; ctx.fillRect(10, floor, sw - 20, 14);
            for (let i = 14; i < sw - 20; i += 14) line(ctx, i, floor + 14, i - 8, floor + 24, '#cdbb9f', 1.5);
            rrect(ctx, bx - 40, floor - 64, 80, 64, 8); ctx.fillStyle = '#c49a6c'; ctx.fill(); ctx.strokeStyle = '#8a6a45'; ctx.lineWidth = 2; ctx.stroke();
            // 推的人（簡化成手掌箭頭）
            arrow(ctx, bx - 40 - 12 - Fv * 9, floor - 32, bx - 42, floor - 32, C.red, 5); text(ctx, 'F ＝ ' + Fv.toFixed(1) + ' N', bx - 46 - Fv * 4.5, floor - 50, { fs, w: 800, c: C.red });
            if (f > 0.05) { arrow(ctx, bx + 10, floor + 4, bx + 10 - f * 9, floor + 4, C.blue, 4); text(ctx, 'f ＝ ' + f.toFixed(1) + ' N', bx + 6, floor + 40, { fs, w: 800, c: C.blue }); }
            rrect(ctx, 14, 12, 180, 30, 15); ctx.fillStyle = moving ? alpha(C.orange, 0.16) : alpha(C.blue, 0.12); ctx.fill();
            text(ctx, moving ? '滑動中：動摩擦力（固定）' : '推不動：靜摩擦力 ＝ F', 104, 27, { fs: fs - 1, w: 800, c: moving ? C.orange : C.blue });
            // f–F 圖
            const gx = stacked ? 8 : sw + 8, gy = stacked ? sh + 6 : 10, gw = stacked ? W - 16 : W - sw - 16, gh = stacked ? H - sh - 16 : H - 20;
            const A = axes(ctx, { x: gx, y: gy, w: gw, h: gh, xmax: 10, ymin: 0, ymax: 8, xl: 'F (N)', yl: 'f (N)', title: 'f–F 圖', xt: [0, 2, 4, 6, 8, 10], yt: [0, 2, 4, 6], fs });
            line(ctx, A.X(0), A.Y(fsMax), A.X(10), A.Y(fsMax), alpha(C.blue, 0.4), 1.2, [5, 4]); text(ctx, '最大靜摩擦', A.X(0.2), A.Y(fsMax) - 9, { fs: fs - 2.5, c: C.blue, al: 'left' });
            ctx.save(); ctx.strokeStyle = C.blue; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(A.X(0), A.Y(0));
            ctx.lineTo(A.X(Math.min(Fv, fsMax)), A.Y(Math.min(Fv, fsMax)));
            if (moving) { ctx.lineTo(A.X(fsMax), A.Y(fk)); ctx.lineTo(A.X(Fv), A.Y(fk)); }
            ctx.stroke(); ctx.restore();
            dot(ctx, A.X(Fv), A.Y(f), 5.5, C.blue, true);
            if (moving) text(ctx, '動摩擦力', A.X(8.5), A.Y(fk) + 12, { fs: fs - 2.5, c: C.orange, w: 700 });
        },
    };
})());

// ===================================================================
// 必修 2-1：物質三態的粒子觀點（溫度越高，粒子越活躍）
// ===================================================================
GPAnim.define('N06', (() => {
    const { C, text, rrect, dot, alpha } = GPAnim;
    const N = 36, pts = GPAnim.particles(N, 11);
    const kinds = [['固態', C.blue, '排列整齊、只在原位振動'], ['液態', C.teal, '彼此靠近、可以滑動流動'], ['氣態', C.red, '距離很遠、快速自由飛行']];
    return {
        title: '物質三態：粒子在做什麼？',
        cap: '• <b>固態</b>：粒子排列整齊，只在固定位置附近振動 ⇒ 有固定形狀和體積<br>• <b>液態</b>：粒子仍彼此靠近，但能互相滑過 ⇒ 體積固定、形狀隨容器<br>• <b>氣態</b>：粒子間距離大、高速亂飛 ⇒ 沒有固定形狀和體積<br>• 溫度越高，粒子運動越劇烈',
        duration: 10,
        height: w => w < 620 ? 3 * 210 + 20 : 290,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, gap = 14;
            const bw = stacked ? W - 16 : (W - 16 - 2 * gap) / 3, bh = stacked ? 200 : H - 16;
            kinds.forEach(([n, c, d], k) => {
                const x0 = 8 + (stacked ? 0 : k * (bw + gap)), y0 = 8 + (stacked ? k * (bh + gap) : 0);
                rrect(ctx, x0, y0, bw, bh, 16); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = alpha(c, 0.6); ctx.lineWidth = 2; ctx.stroke();
                text(ctx, n, x0 + 14, y0 + 18, { fs: fs + 1, w: 900, c, al: 'left' }); text(ctx, d, x0 + 14, y0 + 38, { fs: fs - 2, c: C.sub, al: 'left' });
                const ix = x0 + 16, iy = y0 + 54, iw = bw - 32, ih = bh - 66, R = Math.min(iw, ih) / 22;
                ctx.save(); rrect(ctx, ix - 4, iy - 4, iw + 8, ih + 8, 10); ctx.clip();
                pts.forEach((p, i) => {
                    let px, py;
                    if (k === 0) { const col = i % 6, row = Math.floor(i / 6); px = ix + iw * (0.18 + col * 0.13) + 2.2 * Math.sin(t * 13 + i); py = iy + ih * (0.2 + row * 0.13) + 2.2 * Math.cos(t * 11 + i * 1.7); }
                    else if (k === 1) { const col = i % 7, row = Math.floor(i / 7); const drift = (t * 0.06 * (1 + p.r)) % 1; px = ix + iw * ((col / 7 + drift + 0.05 * Math.sin(t * 3 + i)) % 1); py = iy + ih * (0.42 + row * 0.11) + 3 * Math.sin(t * 4 + i); }
                    else { const sp = 0.35 + 0.4 * p.r; let u = (p.x + Math.cos(p.a) * sp * t) % 2, v = (p.y + Math.sin(p.a) * sp * t) % 2; u = u < 0 ? u + 2 : u; v = v < 0 ? v + 2 : v; u = u > 1 ? 2 - u : u; v = v > 1 ? 2 - v : v; if (i % 3) return; px = ix + R + u * (iw - 2 * R); py = iy + R + v * (ih - 2 * R); }
                    dot(ctx, px, py, R, c);
                });
                ctx.restore();
            });
        },
    };
})());

// ===================================================================
// 必修 5-2：熱是能量的「轉移」——高溫物體把能量傳給低溫物體，直到熱平衡
// ===================================================================
GPAnim.define('N10', (() => {
    const { C, text, rrect, dot, alpha, arrow } = GPAnim;
    const T = 10, N = 30, pa = GPAnim.particles(N, 3), pb = GPAnim.particles(N, 29);
    const temps = t => { const k = 1 - Math.exp(-t / 2.6); return [80 - 30 * k, 20 + 30 * k]; };
    return {
        title: '熱：高溫物體把能量傳給低溫物體，直到溫度相同',
        cap: '• 粒子的平均動能越大，溫度越高（左邊粒子跑得快）<br>• 兩物體接觸後，能量自動由<b>高溫流向低溫</b>，這段轉移的能量才叫做「<b>熱</b>」<br>• 溫度相同時就停止傳熱 ⇒ <b>熱平衡</b>（本例兩物體相同，最後都是 50 °C）<br>• 「熱能」是物體內粒子的能量；「熱」是轉移中的能量，兩者不同',
        duration: T,
        height: w => w < 620 ? 380 : 300,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, [Ta, Tb] = temps(t);
            const bw = (W - 40) / 2, bh = H - 86, y0 = 46;
            [[pa, Ta, 10, C.red, '甲'], [pb, Tb, 10 + bw + 20, C.blue, '乙']].forEach(([ps, Tc, x0, c0, n]) => {
                const mix = (Tc - 20) / 60, col = 'rgb(' + Math.round(46 + 178 * mix) + ',' + Math.round(116 - 47 * mix) + ',' + Math.round(192 - 134 * mix) + ')';
                rrect(ctx, x0, y0, bw, bh, 14); ctx.fillStyle = alpha('#ffffff', 1); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
                text(ctx, n + '　' + Tc.toFixed(0) + ' °C', x0 + 12, y0 - 14, { fs: fs + 1, w: 900, c: col, al: 'left' });
                const sp = 0.08 + 0.5 * Math.sqrt(Tc / 80);
                ps.forEach((p, i) => {
                    let u = (p.x + Math.cos(p.a) * sp * t * (0.6 + p.r)) % 2, v = (p.y + Math.sin(p.a) * sp * t * (0.6 + p.r)) % 2;
                    u = u < 0 ? u + 2 : u; v = v < 0 ? v + 2 : v; u = u > 1 ? 2 - u : u; v = v > 1 ? 2 - v : v;
                    dot(ctx, x0 + 10 + u * (bw - 20), y0 + 10 + v * (bh - 20), 5, col);
                });
            });
            const flow = Ta - Tb;
            if (flow > 1) { const k = Math.min(1, flow / 60); arrow(ctx, 10 + bw - 18, y0 + bh / 2, 10 + bw + 38, y0 + bh / 2, C.orange, 3 + 4 * k); text(ctx, '熱', 10 + bw + 10, y0 + bh / 2 - 18, { fs: fs + 1, w: 900, c: C.orange }); }
            text(ctx, flow > 1 ? '溫差 ' + flow.toFixed(0) + ' °C：能量由甲流向乙' : '溫度相同：熱平衡，不再傳熱', W / 2, H - 18, { fs, w: 800, c: flow > 1 ? C.orange : C.green });
        },
    };
})());

// ===================================================================
// 必修 5-2：氣體分子平均動能與絕對溫度
// ===================================================================
GPAnim.define('N11', (() => {
    const { C, text, rrect, dot, alpha } = GPAnim;
    const N = 40, ps = GPAnim.particles(N, 5);
    return {
        title: '氣體分子：絕對溫度越高，平均動能越大',
        cap: '• 拉動溫度：分子平均速率變快、撞牆更用力<br>• <b>平均動能 ∝ 絕對溫度 T</b>（K）——溫度加倍，平均動能加倍<br>• 絕對溫度 T(K) ＝ 攝氏溫度 ＋ 273；0 K 是分子平均動能最小的極限<br>• 個別分子快慢不一，溫度描述的是「平均」',
        duration: 20,
        state: () => ({ T: 300, ph: ps.map(() => 0) }),
        controls: st => '<label class="ga-range">溫度 <input type="range" data-k="T" min="100" max="900" step="50" value="' + st.T + '"></label>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="T"]').oninput = e => { st.T = +e.target.value; redraw(); }; },
        step(st, dt) { const sp = 0.18 * Math.sqrt(st.T / 300); st.ph = st.ph.map((v, i) => v + dt * sp * (0.5 + ps[i].r)); },
        reset(st) { st.ph = ps.map(() => 0); },
        height: w => w < 620 ? 420 : 300,
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, bw = stacked ? W - 16 : W * 0.6, bh = stacked ? 270 : H - 16;
            rrect(ctx, 8, 8, bw, bh, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#8e98a4'; ctx.lineWidth = 3; ctx.stroke();
            const heat = (st.T - 100) / 800;
            ps.forEach((p, i) => {
                const d = st.ph[i];
                let u = (p.x + Math.cos(p.a) * d) % 2, v = (p.y + Math.sin(p.a) * d) % 2; u = u < 0 ? u + 2 : u; v = v < 0 ? v + 2 : v; u = u > 1 ? 2 - u : u; v = v > 1 ? 2 - v : v;
                dot(ctx, 20 + u * (bw - 24), 20 + v * (bh - 24), 5.5, 'rgb(' + Math.round(46 + 178 * heat) + ',' + Math.round(116 - 47 * heat) + ',' + Math.round(192 - 134 * heat) + ')');
            });
            const x0 = stacked ? 20 : bw + 34, y0 = stacked ? bh + 30 : 30, w0 = stacked ? W - 40 : W - bw - 50;
            text(ctx, 'T ＝ ' + st.T + ' K（' + (st.T - 273) + ' °C）', x0, y0, { fs: fs + 1, w: 900, al: 'left' });
            text(ctx, '平均動能', x0, y0 + 34, { fs, w: 800, c: C.red, al: 'left' });
            rrect(ctx, x0, y0 + 48, w0, 24, 12); ctx.fillStyle = alpha(C.red, 0.1); ctx.fill();
            rrect(ctx, x0, y0 + 48, Math.max(12, w0 * st.T / 900), 24, 12); ctx.fillStyle = C.red; ctx.fill();
            text(ctx, '是 300 K 時的 ' + (st.T / 300).toFixed(2) + ' 倍', x0, y0 + 90, { fs: fs - 1, c: C.sub, al: 'left' });
            text(ctx, '平均速率', x0, y0 + 122, { fs, w: 800, c: C.blue, al: 'left' });
            rrect(ctx, x0, y0 + 136, w0, 24, 12); ctx.fillStyle = alpha(C.blue, 0.1); ctx.fill();
            rrect(ctx, x0, y0 + 136, Math.max(12, w0 * Math.sqrt(st.T / 900)), 24, 12); ctx.fillStyle = C.blue; ctx.fill();
        },
    };
})());

GPAnim.replace('diagN04', 'N04', () => diagGalileo());
GPAnim.replace('diagGalileo', 'Galileo');
GPAnim.replace('diagN05', 'N05');
GPAnim.replace('diagN06', 'N06');
GPAnim.replace('diagN10', 'N10');
GPAnim.replace('diagN11', 'N11');

// ===================================================================
// 必修 4-4：光的反射（入射角＝反射角）
// ===================================================================
GPAnim.define('Reflection', (() => {
    const { C, text, line, arrow, dot, alpha } = GPAnim;
    return {
        title: '反射定律：入射角永遠等於反射角',
        cap: '• 角度都從<b>法線</b>（垂直鏡面的虛線）量起，不是從鏡面量<br>• 拉動入射角：反射角跟著一樣大<br>• 入射光、反射光、法線在同一平面上，且分別在法線兩側',
        duration: 4,
        state: () => ({ a: 40 }),
        controls: st => '<label class="ga-range">入射角 <input type="range" data-k="a" min="5" max="80" step="1" value="' + st.a + '"></label>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="a"]').oninput = e => { st.a = +e.target.value; redraw(); }; },
        height: w => Math.max(250, Math.min(320, w * 0.42)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, cx = W / 2, my = H - 60, L = Math.min(W * 0.4, H - 90), th = st.a * Math.PI / 180;
            ctx.fillStyle = '#dfe7ef'; ctx.fillRect(cx - W * 0.42, my, W * 0.84, 12); for (let x = cx - W * 0.42; x < cx + W * 0.42; x += 12) line(ctx, x, my + 12, x - 8, my + 22, '#9fb0c2', 1.2);
            line(ctx, cx, my, cx, my - L - 10, alpha(C.ink, 0.5), 1.4, [6, 5]); text(ctx, '法線', cx, my - L - 20, { fs: fs - 1.5, c: C.sub });
            const sx = cx - L * Math.sin(th), sy = my - L * Math.cos(th), ex = cx + L * Math.sin(th);
            const k = Math.min(1, (t % 4) / 1.6);                         // 光線依序畫出
            const k1 = Math.min(1, k * 2), k2 = Math.max(0, k * 2 - 1);
            arrow(ctx, sx, sy, sx + (cx - sx) * k1, sy + (my - sy) * k1, C.orange, 3.5);
            if (k2 > 0) arrow(ctx, cx, my, cx + (ex - cx) * k2, my - (my - sy) * k2, C.orange, 3.5);
            ctx.save(); ctx.strokeStyle = C.blue; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, my, 46, -Math.PI / 2 - th, -Math.PI / 2); ctx.stroke();
            ctx.strokeStyle = C.red; ctx.beginPath(); ctx.arc(cx, my, 56, -Math.PI / 2, -Math.PI / 2 + th); ctx.stroke(); ctx.restore();
            text(ctx, '入射角 ' + st.a + '°', cx - 60 * Math.sin(th / 2) - 10, my - 64 * Math.cos(th / 2) - 6, { fs: fs - 1, w: 800, c: C.blue, al: 'right' });
            text(ctx, '反射角 ' + st.a + '°', cx + 70 * Math.sin(th / 2) + 10, my - 70 * Math.cos(th / 2) - 6, { fs: fs - 1, w: 800, c: C.red, al: 'left' });
            dot(ctx, sx, sy, 6, C.yellow, true); text(ctx, '光源', sx, sy - 16, { fs: fs - 1.5, c: C.sub });
        },
    };
})());

// ===================================================================
// 必修 4-4：折射（光由水進入空氣：慢 → 快，偏離法線）
// ===================================================================
GPAnim.define('N16', (() => {
    const { C, text, line, arrow, dot, alpha, rrect } = GPAnim;
    const n1 = 1.33, n2 = 1.0;
    return {
        title: '折射：光從水（慢）進入空氣（快），偏離法線',
        cap: '• 光在水中比在空氣中慢；跨過界面速度改變，前進方向跟著偏折<br>• 由慢到快：折射光<b>偏離法線</b>（折射角 ＞ 入射角）；反過來由快到慢則偏向法線<br>• 看波前（短線）：進入空氣後間距變大＝波長變長，但頻率不變<br>• 入射角大到某個程度，光完全反射回水中（全反射，選修物理Ⅲ再學）',
        duration: 5,
        state: () => ({ a: 30 }),
        controls: st => '<label class="ga-range">入射角 <input type="range" data-k="a" min="0" max="70" step="1" value="' + st.a + '"></label>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="a"]').oninput = e => { st.a = +e.target.value; redraw(); }; },
        height: w => Math.max(300, Math.min(380, w * 0.5)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, cx = W / 2, my = H / 2, L = Math.min(W * 0.42, H / 2 - 20);
            ctx.fillStyle = '#eaf4ff'; ctx.fillRect(0, my, W, H - my); ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, W, my);
            text(ctx, '空氣（快）', 16, 20, { fs, w: 800, c: C.sub, al: 'left' }); text(ctx, '水（慢）', 16, H - 18, { fs, w: 800, c: C.blue, al: 'left' });
            line(ctx, 0, my, W, my, '#9fb7cf', 2);
            line(ctx, cx, 12, cx, H - 12, alpha(C.ink, 0.45), 1.3, [6, 5]); text(ctx, '法線', cx + 6, 22, { fs: fs - 2, c: C.sub, al: 'left' });
            const a = st.a * Math.PI / 180, s2 = n1 * Math.sin(a) / n2, tir = s2 >= 1, b = tir ? 0 : Math.asin(s2);
            const sx = cx - L * Math.sin(a), sy = my + L * Math.cos(a);
            const ph = (t % 5) / 5;
            // 入射光（水中）
            arrow(ctx, sx, sy, cx, my, C.orange, 3.5); dot(ctx, sx, sy, 6, C.yellow, true);
            // 反射光（弱）
            arrow(ctx, cx, my, cx + L * Math.sin(a), my + L * Math.cos(a), alpha(C.orange, tir ? 1 : 0.3), tir ? 3.5 : 2);
            if (!tir) arrow(ctx, cx, my, cx + L * Math.sin(b), my - L * Math.cos(b), C.orange, 3.5);
            // 波前小短線：沿光線移動，水中間距短、空氣中間距長
            const lamW = 22, lamA = lamW * n1 / n2;
            for (let k = 0; k < 12; k++) {
                const d = (k + ph) * lamW; if (d < L) { const u = d / L, px = sx + (cx - sx) * u, py = sy + (my - sy) * u; const nx = Math.cos(a), ny = Math.sin(a); line(ctx, px - nx * 9, py - ny * 9, px + nx * 9, py + ny * 9, C.red, 2.2); }
            }
            if (!tir) for (let k = 0; k < 10; k++) {
                const d = (k + ph) * lamA; if (d < L) { const px = cx + d * Math.sin(b), py = my - d * Math.cos(b); const nx = Math.cos(b), ny = Math.sin(b); line(ctx, px - nx * 9, py - ny * 9, px + nx * 9, py + ny * 9, C.red, 2.2); }
            }
            ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = C.blue; ctx.beginPath(); ctx.arc(cx, my, 44, Math.PI / 2, Math.PI / 2 + a); ctx.stroke();
            if (!tir) { ctx.strokeStyle = C.red; ctx.beginPath(); ctx.arc(cx, my, 54, -Math.PI / 2, -Math.PI / 2 + b); ctx.stroke(); } ctx.restore();
            text(ctx, '入射角 ' + st.a + '°', cx - 14, my + 70, { fs: fs - 1, w: 800, c: C.blue, al: 'right' });
            if (tir) { rrect(ctx, W - 250, 12, 236, 30, 15); ctx.fillStyle = alpha(C.red, 0.12); ctx.fill(); text(ctx, '全反射：光出不去了', W - 132, 27, { fs: fs - 1, w: 800, c: C.red }); }
            else text(ctx, '折射角 ' + (b * 180 / Math.PI).toFixed(0) + '°', cx - 14, my - 70, { fs: fs - 1, w: 800, c: C.red, al: 'right' });
        },
    };
})());

// ===================================================================
// 必修 4-4：雙狹縫干涉（兩個波源的水波疊加，屏幕上亮暗相間）
// ===================================================================
GPAnim.define('N17', (() => {
    const { C, text, line, alpha, rrect } = GPAnim;
    let img = null, iw = 0, ih = 0;
    return {
        title: '雙狹縫干涉：兩道波疊在一起，亮暗相間',
        cap: '• 兩條狹縫像兩個同步的波源，波峰和波峰相遇變更強（<b>建設性干涉</b>，亮紋）<br>• 波峰遇到波谷互相抵消（<b>破壞性干涉</b>，暗紋）<br>• 右邊是屏幕上的亮度：中央最亮，向兩側亮暗交替<br>• 拉長波長或拉近兩縫，亮紋間距變大——干涉是光具有<b>波動性</b>的證據',
        duration: 8,
        state: () => ({ lam: 14, d: 50 }),
        controls: st => '<label class="ga-range">波長 <input type="range" data-k="lam" min="8" max="24" step="1" value="' + st.lam + '"></label><label class="ga-range">兩縫距離 <input type="range" data-k="d" min="24" max="90" step="2" value="' + st.d + '"></label>',
        bind(bar, st, redraw) { bar.querySelectorAll('input[data-k]').forEach(i => i.oninput = () => { st[i.dataset.k] = +i.value; redraw(); }); },
        height: w => Math.max(300, Math.min(380, w * 0.46)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, sw = W - 120, cy = H / 2, wallX = 40, res = 3;
            const cw = Math.floor((sw - wallX) / res), ch = Math.floor(H / res);
            if (!img || iw !== cw || ih !== ch) { img = ctx.createImageData(cw, ch); iw = cw; ih = ch; }
            const k = 2 * Math.PI / st.lam, w = 2 * Math.PI * 0.9, y1 = cy - st.d / 2, y2 = cy + st.d / 2;
            const D = img.data;
            for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) {
                const x = wallX + i * res, y = j * res;
                const r1 = Math.hypot(x - wallX, y - y1), r2 = Math.hypot(x - wallX, y - y2);
                const v = (Math.sin(k * r1 - w * t) / Math.sqrt(1 + r1 / 40) + Math.sin(k * r2 - w * t) / Math.sqrt(1 + r2 / 40)) * 0.5;
                const p = (j * cw + i) * 4, c = v > 0 ? [46, 116, 192] : [224, 69, 58], a = Math.min(1, Math.abs(v) * 1.2);
                D[p] = Math.round(255 - (255 - c[0]) * a); D[p + 1] = Math.round(253 - (253 - c[1]) * a); D[p + 2] = Math.round(248 - (248 - c[2]) * a); D[p + 3] = 255;
            }
            const off = document.createElement('canvas'); off.width = cw; off.height = ch; off.getContext('2d').putImageData(img, 0, 0);
            ctx.imageSmoothingEnabled = true; ctx.drawImage(off, wallX, 0, cw * res, ch * res);
            // 擋板與狹縫
            ctx.fillStyle = '#5b524a'; ctx.fillRect(wallX - 8, 0, 8, H);
            ctx.fillStyle = '#fffdf8'; [y1, y2].forEach(y => ctx.fillRect(wallX - 8, y - 4, 8, 8));
            for (let x = 4; x < wallX - 10; x += 8) line(ctx, x, 10, x, H - 10, alpha(C.blue, 0.25 + 0.2 * Math.sin(x * 0.4 - t * 6)), 2);
            // 屏幕亮度
            const scx = sw + 18, L = sw - wallX;
            rrect(ctx, scx, 6, W - scx - 8, H - 12, 10); ctx.fillStyle = '#26211d'; ctx.fill();
            for (let y = 8; y < H - 8; y += 2) {
                const r1 = Math.hypot(L, y - y1), r2 = Math.hypot(L, y - y2), I = Math.pow(Math.cos(k * (r1 - r2) / 2), 2);
                ctx.fillStyle = 'rgba(255,230,140,' + I.toFixed(3) + ')'; ctx.fillRect(scx + 4, y, (W - scx - 16) * (0.25 + 0.75 * I), 2);
            }
            text(ctx, '屏幕', scx + (W - scx - 8) / 2, 20, { fs: fs - 2, w: 800, c: '#fff' });
            text(ctx, '藍＝波峰　紅＝波谷', wallX + 10, H - 14, { fs: fs - 2, c: C.sub, al: 'left' });
        },
    };
})());

// ===================================================================
// 必修 4-1：電流磁效應（長直導線周圍的磁場，指南針跟著轉）
// ===================================================================
GPAnim.define('N20', (() => {
    const { C, text, line, dot, alpha, rrect } = GPAnim;
    const NC = 8;
    return {
        title: '電流磁效應：通電導線周圍的指南針會轉',
        cap: '• 從上往下看一條直導線：電流<b>穿出紙面 ⊙</b> 時，磁場是<b>逆時針</b>的同心圓<br>• 電流反向（⊗ 穿入紙面），磁場變成順時針，指南針全部反過來<br>• 安培右手定則：大拇指指電流方向，四指彎曲的方向就是磁場方向<br>• 離導線越遠，磁場越弱（指南針越不容易被帶動）',
        duration: 12,
        state: () => ({ dir: 1, on: true, ang: Array(NC * 2).fill(-Math.PI / 2) }),
        controls: () => '<button type="button" class="ga-btn" data-k="dir">電流反向</button><label class="ga-chip" style="--c:#e0771f"><input type="checkbox" data-k="on" checked>通電</label>',
        bind(bar, st, redraw) {
            bar.querySelector('[data-k="dir"]').onclick = () => { st.dir *= -1; redraw(); };
            bar.querySelector('input[data-k="on"]').onchange = e => { st.on = e.target.checked; redraw(); };
        },
        step(st, dt) {
            st.ang = st.ang.map((a, i) => {
                const ring = i < NC ? 0 : 1, th = 2 * Math.PI * (i % NC) / NC;
                const target = st.on ? th - st.dir * Math.PI / 2 : -Math.PI / 2;   // 畫布 y 朝下：th − π/2 才是逆時針切線          // 沒電時指向北（畫面上方）
                let d = Math.atan2(Math.sin(target - a), Math.cos(target - a));
                return a + d * Math.min(1, dt * (ring ? 2.5 : 5));
            });
        },
        height: w => Math.max(300, Math.min(380, w * 0.46)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, cx = W * 0.42, cy = H / 2, R1 = Math.min(H, W) * 0.2, R2 = Math.min(H, W) * 0.38;
            if (st.on) [R1 * 0.6, R1, (R1 + R2) / 2, R2, R2 * 1.18].forEach((r, i) => {
                ctx.save(); ctx.setLineDash([5, 7]); ctx.lineDashOffset = st.dir * t * 30 / (1 + i * 0.5); ctx.strokeStyle = alpha(C.blue, 0.45 - i * 0.06); ctx.lineWidth = 2;
                ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.restore();
            });
            dot(ctx, cx, cy, 16, '#8a6a45');
            if (st.on) { if (st.dir > 0) dot(ctx, cx, cy, 4.5, '#fff'); else { line(ctx, cx - 8, cy - 8, cx + 8, cy + 8, '#fff', 3); line(ctx, cx + 8, cy - 8, cx - 8, cy + 8, '#fff', 3); } }
            st.ang.forEach((a, i) => {
                const r = i < NC ? R1 : R2, th = 2 * Math.PI * (i % NC) / NC, x = cx + r * Math.cos(th), y = cy - r * Math.sin(th) * -1;
                const px = cx + r * Math.cos(th), py = cy + r * Math.sin(th);
                ctx.save(); ctx.translate(px, py); ctx.rotate(a);
                ctx.beginPath(); ctx.arc(0, 0, 15, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#cfc6b9'; ctx.lineWidth = 1.5; ctx.stroke();
                ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(0, -4); ctx.lineTo(0, 4); ctx.closePath(); ctx.fillStyle = C.red; ctx.fill();
                ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(0, -4); ctx.lineTo(0, 4); ctx.closePath(); ctx.fillStyle = '#9aa3ad'; ctx.fill();
                ctx.restore();
            });
            const lx = W * 0.78;
            text(ctx, st.on ? (st.dir > 0 ? '電流 ⊙ 穿出紙面' : '電流 ⊗ 穿入紙面') : '沒有電流', lx, 40, { fs: fs + 1, w: 900, c: C.orange });
            text(ctx, st.on ? (st.dir > 0 ? '磁場：逆時針' : '磁場：順時針') : '指南針都指北', lx, 66, { fs, w: 800, c: C.blue });
            text(ctx, '紅色針頭＝N 極', lx, 92, { fs: fs - 2, c: C.sub });
            text(ctx, '（從上往下看）', lx, 112, { fs: fs - 2, c: C.sub });
        },
    };
})());

// ===================================================================
// 必修 4-2：磁鐵自由落下穿過線圈，感應電流 I–t 圖
// ===================================================================
GPAnim.define('N21', (() => {
    const { C, text, rrect, line, arrow, dot, alpha, axes } = GPAnim;
    const T = 3.2, z0 = -1.6, g = 0.62;                                   // 相對單位：線圈在 z = 0
    const z = t => z0 + 0.25 * t + 0.5 * g * t * t;                       // 給一點初速，看得清楚
    const vz = t => 0.25 + g * t;
    const flux = x => 1 / Math.pow(1 + x * x / 0.09, 1.5);
    const dflux = x => -3 * x / 0.09 / Math.pow(1 + x * x / 0.09, 2.5);
    const I = t => dflux(z(t)) * vz(t) / 10;                             // I ∝ −dΦ/dt
    return {
        title: '電磁感應：磁鐵掉過線圈，電流先正後負',
        cap: '• 磁鐵<b>靠近</b>線圈：穿過線圈的磁力線變多 ⇒ 產生一個方向的電流<br>• 磁鐵<b>離開</b>線圈：磁力線變少 ⇒ 電流反向（冷次定律：感應電流總是反抗穿過線圈的磁場變化）<br>• 磁鐵在線圈正中央時，穿過的磁力線最多，但那一瞬間沒有在變 ⇒ 電流為 0<br>• 離開時速度較快，所以第二個峰比較高、比較窄',
        duration: T,
        height: w => w < 620 ? 560 : 340,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, sw = stacked ? W : W * 0.42, sh = stacked ? 280 : H;
            const cx = sw * 0.42, top = 20, bot = sh - 20, Z = zz => top + (zz - (-1.7)) / 3.4 * (bot - top);
            // 線圈
            const cyc = Z(0);
            for (let i = -4; i <= 4; i++) { ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cyc + i * 6, 54, 12, 0, 0, 7); ctx.strokeStyle = '#c0803f'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
            // 檢流計
            const gx = sw * 0.82, gy = cyc;
            line(ctx, cx + 54, cyc - 20, gx - 22, gy - 10, '#c0803f', 2); line(ctx, cx + 54, cyc + 20, gx - 22, gy + 10, '#c0803f', 2);
            ctx.beginPath(); ctx.arc(gx, gy, 24, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#8e98a4'; ctx.lineWidth = 2; ctx.stroke();
            const nd = Math.max(-1, Math.min(1, I(t) / 1.2)) * 1.1; line(ctx, gx, gy + 12, gx + 22 * Math.sin(nd), gy + 12 - 22 * Math.cos(nd), C.red, 2.5);
            text(ctx, 'G', gx, gy + 36, { fs: fs - 1, w: 800, c: C.sub });
            // 磁鐵
            const mz = Z(z(t)), mh = 56;
            if (mz < bot + 40) {
                rrect(ctx, cx - 14, mz - mh / 2, 28, mh / 2, 4); ctx.fillStyle = C.red; ctx.fill();
                rrect(ctx, cx - 14, mz, 28, mh / 2, 4); ctx.fillStyle = C.blue; ctx.fill();
                text(ctx, 'N', cx, mz + mh / 4, { fs: fs - 1, w: 900, c: '#fff' }); text(ctx, 'S', cx, mz - mh / 4, { fs: fs - 1, w: 900, c: '#fff' });
                arrow(ctx, cx - 30, mz - 10, cx - 30, mz + 10 + vz(t) * 14, C.ink, 2.4);
            }
            // I–t 圖
            const gx0 = stacked ? 8 : sw + 8, gy0 = stacked ? sh + 8 : 10, gw = stacked ? W - 16 : W - sw - 16, gh = stacked ? H - sh - 16 : H - 20;
            const A = axes(ctx, { x: gx0, y: gy0, w: gw, h: gh, xmax: T, ymin: -1.6, ymax: 1.6, xl: 't', yl: '感應電流 I', title: 'I–t 圖', xt: [], yt: [], fs });
            ctx.save(); ctx.strokeStyle = C.orange; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.beginPath();
            for (let i = 0; i <= 200; i++) { const tt = t * i / 200; const y = A.Y(Math.max(-1.6, Math.min(1.6, I(tt)))); i ? ctx.lineTo(A.X(tt), y) : ctx.moveTo(A.X(tt), y); }
            ctx.stroke(); ctx.restore(); dot(ctx, A.X(t), A.Y(Math.max(-1.6, Math.min(1.6, I(t)))), 5, C.orange, true);
            const tc = (-0.25 + Math.sqrt(0.0625 + 2 * g * 1.6)) / g;   // 通過線圈中央的時刻
            line(ctx, A.X(tc), A.T, A.X(tc), A.B, alpha(C.ink, 0.3), 1.2, [4, 4]); text(ctx, '在線圈中央', A.X(tc), A.T - 4, { fs: fs - 2.5, c: C.sub });
            text(ctx, '靠近', A.X(tc * 0.6), A.Y(1.3), { fs: fs - 2, c: C.sub }); text(ctx, '離開', A.X(tc + (T - tc) * 0.45), A.Y(-1.3), { fs: fs - 2, c: C.sub });
        },
    };
})());

// ===================================================================
// 必修 4-2（生活用電）：家用並聯電路與無熔絲開關跳脫
// ===================================================================
GPAnim.define('N22', (() => {
    const { C, text, rrect, line, dot, alpha } = GPAnim;
    const AP = [['電燈', 0.5, '💡'], ['電扇', 0.5, '🌀'], ['電鍋', 8, '🍚'], ['吹風機', 10, '💨'], ['微波爐', 7, '📦']];
    const LIMIT = 20;
    return {
        title: '家庭用電：電器並聯，總電流超過額定就跳電',
        cap: '• 家裡的插座都是<b>並聯</b>：每台電器都分到 110 V，彼此獨立開關<br>• 每多開一台，<b>總電流</b>就加上那台的電流（電壓不會變小）<br>• 總電流超過無熔絲開關的額定電流（這裡 20 A）⇒ <b>跳脫斷電</b>，避免電線過熱起火<br>• 試試看：電鍋＋吹風機＋微波爐＝25 A，會跳電',
        duration: 6,
        state: () => ({ on: [true, false, true, false, false], trip: false }),
        controls: () => AP.map((a, i) => '<label class="ga-chip" style="--c:#2e74c0"><input type="checkbox" data-i="' + i + '"' + ([0, 2].includes(i) ? ' checked' : '') + '>' + a[0] + ' ' + a[1] + ' A</label>').join('') + '<button type="button" class="ga-btn" data-k="rst">重新送電</button>',
        bind(bar, st, redraw) {
            bar.querySelectorAll('input[data-i]').forEach(i => i.onchange = () => { st.on[+i.dataset.i] = i.checked; if (st.on.reduce((s, o, k) => s + (o ? AP[k][1] : 0), 0) > LIMIT) st.trip = true; redraw(); });
            bar.querySelector('[data-k="rst"]').onclick = () => { st.trip = false; st.on = st.on.map(() => false); st.on[0] = true; bar.querySelectorAll('input[data-i]').forEach((i, k) => i.checked = st.on[k]); redraw(); };
        },
        height: w => Math.max(320, Math.min(380, w * 0.45)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, x0 = 40, x1 = W - 30, yTop = 70, yBot = H - 70, n = AP.length;
            const tot = st.trip ? 0 : st.on.reduce((s, o, k) => s + (o ? AP[k][1] : 0), 0);
            // 開關
            rrect(ctx, 8, (yTop + yBot) / 2 - 40, 56, 80, 10); ctx.fillStyle = st.trip ? alpha(C.red, 0.15) : '#fff'; ctx.fill(); ctx.strokeStyle = st.trip ? C.red : '#8e98a4'; ctx.lineWidth = 2; ctx.stroke();
            text(ctx, '開關', 36, (yTop + yBot) / 2 - 20, { fs: fs - 2, w: 800, c: C.sub }); text(ctx, st.trip ? 'OFF' : 'ON', 36, (yTop + yBot) / 2 + 6, { fs, w: 900, c: st.trip ? C.red : C.green });
            text(ctx, LIMIT + ' A', 36, (yTop + yBot) / 2 + 26, { fs: fs - 2, c: C.sub });
            const live = !st.trip;
            line(ctx, 64, yTop, x1, yTop, live ? C.red : '#c9c2b8', 4); line(ctx, 64, yBot, x1, yBot, live ? '#3a3330' : '#c9c2b8', 4);
            text(ctx, '火線', 70, yTop - 12, { fs: fs - 2, c: C.red, al: 'left' }); text(ctx, '中性線', 70, yBot + 16, { fs: fs - 2, c: C.sub, al: 'left' });
            const gap = (x1 - 110) / n;
            AP.forEach((a, i) => {
                const x = 120 + i * gap + gap / 2 - 20, on = st.on[i] && live;
                line(ctx, x, yTop, x, yBot, on ? C.orange : '#d8d0c4', on ? 3 : 2);
                rrect(ctx, x - 34, (yTop + yBot) / 2 - 30, 68, 60, 12); ctx.fillStyle = on ? '#fff7e0' : '#fff'; ctx.fill(); ctx.strokeStyle = on ? C.orange : '#d8d0c4'; ctx.lineWidth = 2; ctx.stroke();
                text(ctx, a[2], x, (yTop + yBot) / 2 - 8, { fs: fs + 6 });
                text(ctx, a[0], x, (yTop + yBot) / 2 + 16, { fs: fs - 2, w: 800, c: on ? C.ink : C.sub });
                if (on) for (let k = 0; k < 4; k++) { const u = ((t * (0.4 + a[1] / 12) + k / 4) % 1); dot(ctx, x, yTop + u * (yBot - yTop), 3, C.orange); }
                text(ctx, a[1] + ' A', x + 6, yTop + 16, { fs: fs - 2.5, c: on ? C.orange : C.sub, al: 'left' });
            });
            // 總電流表
            const bw = Math.min(360, W - 220), bx = (W - bw) / 2, by = 14;
            rrect(ctx, bx, by, bw, 26, 13); ctx.fillStyle = alpha(C.ink, 0.06); ctx.fill();
            const req = st.on.reduce((s, o, k) => s + (o ? AP[k][1] : 0), 0);
            rrect(ctx, bx, by, Math.max(10, bw * Math.min(1, (st.trip ? req : tot) / 30)), 26, 13); ctx.fillStyle = st.trip || tot > LIMIT ? C.red : tot > 15 ? C.orange : C.green; ctx.fill();
            line(ctx, bx + bw * LIMIT / 30, by - 4, bx + bw * LIMIT / 30, by + 30, C.red, 2, [4, 3]);
            text(ctx, st.trip ? '超過 20 A，跳電了！（需要 ' + req + ' A）' : '總電流 ' + tot + ' A', bx + bw / 2, by + 13, { fs: fs - 1, w: 900, c: st.trip ? '#fff' : C.ink });
            text(ctx, '20 A', bx + bw * LIMIT / 30 + 4, by + 40, { fs: fs - 2.5, c: C.red, al: 'left' });
            text(ctx, '每台電器都是 110 V', W / 2, H - 20, { fs: fs - 1.5, c: C.sub });
        },
    };
})());

// ===================================================================
// 必修 5-4：核分裂連鎖反應（有／無控制棒）
// ===================================================================
GPAnim.define('N13', (() => {
    const { C, text, dot, alpha, rrect } = GPAnim;
    const T = 9, COLS = 9, ROWS = 5;
    function init(st) {
        st.nuc = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) st.nuc.push({ u: (c + 0.5 + (r % 2) * 0.3) / COLS, v: (r + 0.5) / ROWS, alive: true, ft: -1 });
        st.n = [{ u: -0.02, v: st.nuc[Math.floor(ROWS / 2) * COLS].v, du: 0.35, dv: 0, alive: true }]; st.frags = []; st.count = 0; st.seed = 3;
    }
    const rnd = st => ((st.seed = (st.seed * 16807) % 2147483647) / 2147483647);
    return {
        title: '核分裂：一顆中子打開連鎖反應',
        cap: '• 中子撞上鈾-235，原子核分裂成兩個較輕的核，放出能量，同時再放出 2～3 個中子<br>• 新的中子再去撞別的鈾核 ⇒ <b>連鎖反應</b>，分裂數目急速增加（原子彈）<br>• 核電廠用<b>控制棒</b>吸收多餘的中子，讓每次分裂平均只引發下一次分裂，穩定放出能量<br>• 分裂後的總質量略少；少掉的質量依 E ＝ mc² 變成能量',
        duration: T,
        state: () => { const st = { rods: false }; init(st); return st; },
        reset: init,
        controls: () => '<label class="ga-chip" style="--c:#6f6862"><input type="checkbox" data-k="rods">放入控制棒</label>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="rods"]').onchange = e => { st.rods = e.target.checked; st.t = 0; init(st); redraw(); }; },
        step(st, dt) {
            st.n.forEach(n => {
                if (!n.alive) return; n.u += n.du * dt; n.v += n.dv * dt;
                if (n.u < -0.05 || n.u > 1.05 || n.v < -0.05 || n.v > 1.05) n.alive = false;
                if (n.life !== undefined && (n.life -= dt) < 0) n.alive = false;   // 被控制棒吸收
                st.nuc.forEach(k => {
                    if (!n.alive || !k.alive) return;
                    if (Math.hypot((n.u - k.u) * 1.6, n.v - k.v) < 0.07) {
                        n.alive = false; k.alive = false; k.ft = st.t; st.count++;
                        const m = 2 + (rnd(st) < 0.5 ? 1 : 0);
                        const near = st.nuc.filter(q => q.alive && !q.tg).map(q => [q, Math.hypot((q.u - k.u) * 1.6, q.v - k.v)]).sort((x, y) => x[1] - y[1]);
                        for (let i = 0; i < m; i++) {
                            const hit = !st.rods || i === 0, q = hit && near[i] ? near[i][0] : null;
                            let a = rnd(st) * 6.283; if (q) { q.tg = true; a = Math.atan2(q.v - k.v, (q.u - k.u) * 1.6) + (rnd(st) - 0.5) * 0.15; }
                            st.n.push({ u: k.u, v: k.v, du: 0.5 * Math.cos(a) / 1.6, dv: 0.5 * Math.sin(a), alive: true, life: q ? 9 : (st.rods ? 0.35 : 9) });
                        }
                        const a = rnd(st) * 6.283; st.frags.push({ u: k.u, v: k.v, du: 0.08 * Math.cos(a), dv: 0.12 * Math.sin(a), t0: st.t }, { u: k.u, v: k.v, du: -0.08 * Math.cos(a), dv: -0.12 * Math.sin(a), t0: st.t });
                    }
                });
            });
            st.frags.forEach(f => { f.u += f.du * dt; f.v += f.dv * dt; });
        },
        height: w => Math.max(300, Math.min(380, w * 0.46)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, x0 = 16, y0 = 44, w = W - 32, h = H - 60;
            const P = (u, v) => [x0 + u * w, y0 + v * h];
            if (st.rods) for (let c = 3; c < COLS; c += 3) { const x = x0 + (c / COLS) * w - 6; rrect(ctx, x, y0 - 6, 12, h + 12, 6); ctx.fillStyle = alpha('#5b524a', 0.55); ctx.fill(); }
            st.nuc.forEach(k => {
                const [x, y] = P(k.u, k.v);
                if (k.alive) { dot(ctx, x, y, 11, C.green); text(ctx, '235', x, y, { fs: 9, w: 800, c: '#fff' }); }
                else if (t - k.ft < 0.5) { ctx.save(); ctx.globalAlpha = 1 - (t - k.ft) / 0.5; dot(ctx, x, y, 14 + 40 * (t - k.ft), C.yellow); ctx.restore(); }
            });
            st.frags.forEach(f => { const [x, y] = P(f.u, f.v); dot(ctx, x, y, 7, alpha(C.purple, 0.8)); });
            st.n.forEach(n => { if (!n.alive) return; const [x, y] = P(n.u, n.v); dot(ctx, x, y, 5.5, C.blue, true); });
            text(ctx, '分裂次數：' + st.count, 18, 22, { fs: fs + 1, w: 900, al: 'left', c: st.rods ? C.ink : C.red });
            [[C.blue, '中子'], [C.green, '鈾-235'], [C.purple, '分裂碎片']].forEach(([c, n], i) => { dot(ctx, 150 + i * 92, 22, 5.5, c); text(ctx, n, 160 + i * 92, 22, { fs: fs - 2, c: C.sub, al: 'left' }); });
        },
    };
})());

GPAnim.replace('diagReflection', 'Reflection');
window.diagN16 = () => diagLightHistory() + diagReflection() + GPAnim.html('N16');
GPAnim.replace('diagN17', 'N17');
GPAnim.replace('diagN20', 'N20');
GPAnim.replace('diagN21', 'N21');
GPAnim.replace('diagN22', 'N22');
GPAnim.replace('diagN13', 'N13');

// ===================================================================
// 必修 6-1：光電效應（頻率決定能不能打出電子，強度決定打出多少）
// ===================================================================
GPAnim.define('N23', (() => {
    const { C, text, rrect, line, arrow, dot, alpha, axes } = GPAnim;
    const f0 = 5.5;                                           // 截止頻率（×10¹⁴ Hz，示意）
    const fcol = f => f < 4.3 ? '#c0392b' : f < 5.1 ? '#e67e22' : f < 5.4 ? '#f1c40f' : f < 6.1 ? '#2ecc71' : f < 6.7 ? '#3498db' : f < 7.5 ? '#6c3fc4' : '#8e44ad';
    return {
        title: '光電效應：頻率決定「打不打得出」，強度決定「打出多少」',
        cap: '• 光是一顆顆<b>光子</b>，每顆能量 ∝ 頻率<br>• 頻率低於<b>截止頻率</b>：光再強、照再久，也打不出電子<br>• 頻率夠高：電子立刻飛出；頻率越高，電子的最大動能越大（右圖直線）<br>• 光越強＝光子越多 ⇒ 打出的電子越多，但每個電子的最大動能不變',
        duration: 6,
        state: () => ({ f: 7, I: 3, ph: [], el: [], seed: 5 }),
        controls: st => '<label class="ga-range">頻率 <input type="range" data-k="f" min="3.8" max="9" step="0.1" value="' + st.f + '"></label><label class="ga-range">強度 <input type="range" data-k="I" min="1" max="6" step="1" value="' + st.I + '"></label>',
        bind(bar, st, redraw) { bar.querySelectorAll('input[data-k]').forEach(i => i.oninput = () => { st[i.dataset.k] = +i.value; redraw(); }); },
        reset(st) { st.ph = []; st.el = []; },
        step(st, dt) {
            const rnd = () => ((st.seed = (st.seed * 16807) % 2147483647) / 2147483647);
            if (rnd() < st.I * dt * 3) st.ph.push({ u: 0, v: 0.15 + rnd() * 0.7 });
            st.ph.forEach(p => p.u += dt * 1.1);
            st.ph = st.ph.filter(p => { if (p.u >= 1) { if (st.f > f0) st.el.push({ u: 1, v: p.v, s: Math.sqrt(st.f - f0) * 0.55, a: (rnd() - 0.5) * 1.2 }); return false; } return true; });
            st.el.forEach(e => { e.u -= e.s * dt * Math.cos(e.a); e.v += e.s * dt * Math.sin(e.a) * 0.6; });
            st.el = st.el.filter(e => e.u > -0.2 && e.v > -0.1 && e.v < 1.1);
        },
        height: w => w < 620 ? 560 : 330,
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, sw = stacked ? W : W * 0.56, sh = stacked ? 280 : H;
            const mx = sw - 70, y0 = 30, y1 = sh - 40, c = fcol(st.f);
            rrect(ctx, mx, y0, 40, y1 - y0, 6); ctx.fillStyle = '#b8c0c8'; ctx.fill(); text(ctx, '金屬', mx + 20, y1 + 16, { fs: fs - 1, w: 800, c: C.sub });
            dot(ctx, 30, (y0 + y1) / 2, 16, c); text(ctx, '光源', 30, (y0 + y1) / 2 + 28, { fs: fs - 2, c: C.sub });
            st.ph.forEach(p => {
                const x = 50 + p.u * (mx - 52), y = y0 + p.v * (y1 - y0);
                ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.beginPath();
                for (let k = 0; k <= 16; k++) { const xx = x - 24 + k * 1.5, yy = y + 5 * Math.sin(k * 0.8 * st.f / 6); k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); ctx.restore();
            });
            st.el.forEach(e => { const x = mx - 4 - (1 - e.u) * (mx - 50) * 0.9, y = y0 + e.v * (y1 - y0); dot(ctx, x, y, 5, C.blue, true); text(ctx, '−', x, y, { fs: 9, w: 900, c: '#fff' }); });
            text(ctx, st.f > f0 ? '打出電子！' : '頻率太低：打不出電子', 14, 16, { fs, w: 900, c: st.f > f0 ? C.blue : C.red, al: 'left' });
            // Ek–f 圖
            const gx = stacked ? 8 : sw + 8, gy = stacked ? sh + 8 : 10, gw = stacked ? W - 16 : W - sw - 16, gh = stacked ? H - sh - 16 : H - 20;
            const A = axes(ctx, { x: gx, y: gy, w: gw, h: gh, xmax: 9, ymin: 0, ymax: 4, xl: '頻率 f', yl: '電子最大動能', title: '電子最大動能 vs 頻率', xt: [], yt: [], fs });
            line(ctx, A.X(f0), A.Y(0), A.X(9), A.Y((9 - f0) * 1.0), C.blue, 3);
            line(ctx, A.X(f0), A.T, A.X(f0), A.B, alpha(C.red, 0.5), 1.4, [5, 4]); text(ctx, '截止頻率 f₀', A.X(f0), A.B + 10, { fs: fs - 2.5, c: C.red });
            dot(ctx, A.X(st.f), A.Y(Math.max(0, st.f - f0)), 6.5, c, true);
            text(ctx, '頻率越高，電子飛得越快', A.X(7.2), A.Y(3.2), { fs: fs - 2.5, c: C.sub });
        },
    };
})());

// ===================================================================
// 必修 6-4：氫原子能階與光譜（電子往下跳，放出特定顏色的光）
// ===================================================================
GPAnim.define('N24', (() => {
    const { C, text, line, arrow, dot, alpha, rrect } = GPAnim;
    const E = n => -13.6 / (n * n);
    const JUMPS = [[3, 2, 656, '#e0453a'], [4, 2, 486, '#2fb5c9'], [5, 2, 434, '#4b5bd6'], [6, 2, 410, '#7b4fa6'], [2, 1, 122, '#9aa0a7'], [3, 1, 103, '#9aa0a7']];
    const T = JUMPS.length * 2;
    return {
        title: '氫原子能階：電子往下跳，放出特定顏色的光',
        cap: '• 電子只能待在特定的能階（能量不連續），n 越大能量越高（越接近 0）<br>• 電子從高能階跳到低能階，放出一顆光子，光子能量 ＝ 兩能階的能量差<br>• 能量差固定 ⇒ 光的顏色（波長）固定 ⇒ 光譜是一條條<b>亮線</b>，不是連續的彩虹<br>• 跳回 n ＝ 2 的四條在可見光範圍；跳回 n ＝ 1 的是紫外線（看不見，灰色表示）',
        duration: T,
        height: w => Math.max(340, Math.min(420, w * 0.5)),
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, x0 = 70, x1 = W * 0.58, top = 30, bot = H - 90;
            const Y = e => top + (e / -13.6) * (bot - top);
            for (let n = 1; n <= 6; n++) { const y = Y(E(n)); line(ctx, x0, y, x1, y, n === 1 ? C.ink : '#9aa0a7', n <= 2 ? 2.4 : 1.6); if (n <= 4) { text(ctx, 'n＝' + n, x0 - 8, y + (n === 4 ? 4 : 0), { fs: fs - 1.5, w: 800, c: C.sub, al: 'right' }); text(ctx, E(n).toFixed(2) + ' eV', x1 + 6, y + (n === 4 ? 4 : 0), { fs: fs - 2.5, c: C.sub, al: 'left' }); } }
            text(ctx, 'n＝5、6…', x0 - 8, Y(E(6)) - 8, { fs: fs - 3, c: C.sub, al: 'right' });
            line(ctx, x0, Y(0), x1, Y(0), alpha(C.ink, 0.3), 1, [4, 4]); text(ctx, '0 eV', x1 + 6, Y(0) - 8, { fs: fs - 2.5, c: C.sub, al: 'left' });
            const k = Math.min(JUMPS.length - 1, Math.floor(t / 2)), u = (t % 2) / 2, [a, b, lam, col] = JUMPS[k];
            const ex = x0 + (x1 - x0) * (0.2 + 0.11 * k);
            const ya = Y(E(a)), yb = Y(E(b)), p = Math.min(1, u / 0.45);
            arrow(ctx, ex, ya, ex, ya + (yb - ya) * p, col, 3);
            dot(ctx, ex, ya + (yb - ya) * p, 7, C.blue, true);
            if (u > 0.45) { const q = (u - 0.45) / 0.55, sx = ex + 12, sy = (ya + yb) / 2;
                ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 30; i++) { const xx = sx + q * 140 + i * 2, yy = sy + 6 * Math.sin(i * 0.9); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); ctx.restore(); }
            text(ctx, 'n＝' + a + ' → n＝' + b + '：λ ≈ ' + lam + ' nm', W * 0.62, 24, { fs, w: 900, c: col === '#9aa0a7' ? C.sub : col, al: 'left' });
            // 光譜
            const sx0 = 70, sx1 = W - 30, sy = H - 52;
            const g = ctx.createLinearGradient(sx0, 0, sx1, 0); ['#7b2cbf', '#3a56d6', '#21a9c9', '#2fb55a', '#e8d23a', '#e98a2a', '#d63a2f'].forEach((c, i) => g.addColorStop(i / 6, c));
            rrect(ctx, sx0, sy, sx1 - sx0, 34, 6); ctx.fillStyle = '#1e1a17'; ctx.fill();
            text(ctx, '可見光譜（400–700 nm）', sx0, sy - 12, { fs: fs - 2, c: C.sub, al: 'left' });
            JUMPS.slice(0, k + (u > 0.6 ? 1 : 0)).forEach(([, , l, c]) => { if (l < 400) return; const x = sx0 + (l - 400) / 300 * (sx1 - sx0); ctx.fillStyle = c; ctx.fillRect(x - 2.5, sy + 2, 5, 30); });
        },
    };
})());

// ===================================================================
// 必修 2-3・5-4：放射性衰變與半衰期
// ===================================================================
GPAnim.define('N26', (() => {
    const { C, text, dot, alpha, axes, curve, line } = GPAnim;
    const N0 = 100, HL = 2, T = 10;
    return {
        title: '半衰期：每過一個半衰期，剩下一半',
        cap: '• 每個原子核什麼時候衰變是<b>隨機</b>的，但大量原子核一起看，有固定的規律<br>• 每經過一個<b>半衰期</b>，未衰變的數量剩下原來的一半：100 → 50 → 25 → 12.5…<br>• 綠色＝還沒衰變；灰色＝已衰變。右圖的點是實際數到的，曲線是理論值<br>• 半衰期不受溫度、壓力影響',
        duration: T,
        state: () => { const s = { seed: 9 }; s.life = Array.from({ length: N0 }, () => -HL / Math.LN2 * Math.log(1 - ((s.seed = (s.seed * 16807) % 2147483647) / 2147483647))); return s; },
        reset(st) { st.life = st.life.map(() => -HL / Math.LN2 * Math.log(1 - ((st.seed = (st.seed * 16807) % 2147483647) / 2147483647))); },
        height: w => w < 620 ? 560 : 320,
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, sw = stacked ? W : W * 0.42, sh = stacked ? 280 : H;
            const g = 10, cell = Math.min((sw - 30) / g, (sh - 50) / g);
            st.life.forEach((L, i) => { const x = 16 + (i % g + 0.5) * cell, y = 40 + (Math.floor(i / g) + 0.5) * cell; dot(ctx, x, y, cell * 0.36, t < L ? C.green : alpha('#9aa0a7', 0.45)); });
            const left = st.life.filter(L => L > t).length;
            text(ctx, '還沒衰變：' + left + ' 個', 16, 20, { fs: fs + 1, w: 900, c: C.green, al: 'left' });
            const gx = stacked ? 8 : sw + 8, gy = stacked ? sh + 8 : 10, gw = stacked ? W - 16 : W - sw - 16, gh = stacked ? H - sh - 16 : H - 20;
            const A = axes(ctx, { x: gx, y: gy, w: gw, h: gh, xmax: T, ymin: 0, ymax: 100, xl: '時間（年）', yl: '剩下數目', title: 'N–t 圖（半衰期 2 年）', xt: [0, 2, 4, 6, 8, 10], yt: [0, 25, 50, 100], fs });
            curve(ctx, tt => N0 * Math.pow(0.5, tt / HL), 0, T, A.X, A.Y, alpha(C.green, 0.45), 2.4);
            [1, 2, 3].forEach(k => { line(ctx, A.X(k * HL), A.Y(0), A.X(k * HL), A.Y(N0 / Math.pow(2, k)), alpha(C.ink, 0.25), 1, [3, 4]); });
            for (let k = 0; k <= Math.floor(t * 4); k++) { const tt = k / 4; dot(ctx, A.X(tt), A.Y(st.life.filter(L => L > tt).length), 2.8, C.green); }
            dot(ctx, A.X(t), A.Y(left), 6, C.green, true);
        },
    };
})());

// ===================================================================
// 必修 6-1：黑體輻射（溫度越高，峰值往短波長移、總量暴增）
// ===================================================================
GPAnim.define('N28', (() => {
    const { C, text, dot, alpha, axes, rrect, line } = GPAnim;
    const B = (l, T) => { const x = 1.4388e7 / (l * T); return 1 / (Math.pow(l / 1000, 5) * (Math.exp(x) - 1)); };      // l：nm
    const glow = T => T < 1500 ? '#3a1a10' : T < 2500 ? '#b8321f' : T < 3500 ? '#e8742a' : T < 4500 ? '#f5b04a' : T < 5500 ? '#fbe3a0' : T < 7000 ? '#fff7ea' : '#d9e6ff';
    return {
        title: '黑體輻射：溫度越高，越亮、顏色越偏藍',
        cap: '• 拉動溫度：曲線最高點（峰值）往<b>短波長</b>移動——溫度越高，顏色由紅 → 橙 → 白 → 偏藍<br>• 曲線下面積（總輻射量）隨溫度急速增加<br>• 太陽表面約 5800 K，峰值在可見光；人體約 310 K，峰值在紅外線<br>• 古典理論解釋不了這條曲線，普朗克因此提出「能量量子化」',
        duration: 6,
        state: () => ({ T: 5000 }),
        controls: st => '<label class="ga-range">溫度 <input type="range" data-k="T" min="2500" max="8000" step="100" value="' + st.T + '"></label>',
        bind(bar, st, redraw) { bar.querySelector('input[data-k="T"]').oninput = e => { st.T = +e.target.value; redraw(); }; },
        height: w => Math.max(300, Math.min(360, w * 0.44)),
        draw(ctx, W, H, t, st) {
            const fs = W < 620 ? 12 : 13.5, ox = 110;
            // 發光的物體
            const r = 34 + 6 * Math.sin(t * 3) * 0.2, cy = H / 2;
            const g = ctx.createRadialGradient(55, cy, 4, 55, cy, r + 18); g.addColorStop(0, glow(st.T)); g.addColorStop(0.7, glow(st.T)); g.addColorStop(1, alpha('#ffffff', 0));
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(55, cy, r + 18, 0, 7); ctx.fill();
            text(ctx, st.T + ' K', 55, cy + r + 30, { fs, w: 900 });
            const A = axes(ctx, { x: ox, y: 8, w: W - ox - 8, h: H - 16, xmax: 2000, ymin: 0, ymax: 1, xl: '波長 (nm)', yl: '輻射強度', title: '能量分布', xt: [0, 500, 1000, 1500, 2000], yt: [], fs });
            const norm = B(2.898e6 / 8000, 8000);
            // 可見光帶
            const vg = ctx.createLinearGradient(A.X(400), 0, A.X(700), 0); ['#7b2cbf', '#3a56d6', '#2fb55a', '#e8d23a', '#d63a2f'].forEach((c, i) => vg.addColorStop(i / 4, c));
            ctx.save(); ctx.globalAlpha = 0.14; ctx.fillStyle = vg; ctx.fillRect(A.X(400), A.T, A.X(700) - A.X(400), A.B - A.T); ctx.restore();
            text(ctx, '可見光', A.X(550), A.T + 8, { fs: fs - 2.5, c: C.sub });
            [3000, 4000, 5000, 6000, 7000].forEach(T0 => { if (Math.abs(T0 - st.T) < 50) return; ctx.save(); ctx.strokeStyle = alpha(C.ink, 0.12); ctx.lineWidth = 1.2; ctx.beginPath(); for (let l = 80; l <= 2000; l += 10) { const y = A.Y(Math.min(1.05, B(l, T0) / norm)); l === 80 ? ctx.moveTo(A.X(l), y) : ctx.lineTo(A.X(l), y); } ctx.stroke(); ctx.restore(); });
            ctx.save(); ctx.beginPath(); ctx.moveTo(A.X(80), A.Y(0)); for (let l = 80; l <= 2000; l += 5) ctx.lineTo(A.X(l), A.Y(Math.min(1.05, B(l, st.T) / norm))); ctx.lineTo(A.X(2000), A.Y(0)); ctx.closePath();
            ctx.fillStyle = alpha(C.orange, 0.18); ctx.fill(); ctx.strokeStyle = C.orange; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
            const lp = 2.898e6 / st.T; dot(ctx, A.X(lp), A.Y(B(lp, st.T) / norm), 6, C.red, true);
            line(ctx, A.X(lp), A.Y(B(lp, st.T) / norm), A.X(lp), A.B, alpha(C.red, 0.5), 1.2, [4, 4]);
            text(ctx, '峰值 ≈ ' + lp.toFixed(0) + ' nm', A.X(lp) + 8, A.Y(B(lp, st.T) / norm) - 12, { fs: fs - 1, w: 800, c: C.red, al: 'left' });
        },
    };
})());

// ===================================================================
// 必修 4-3：電磁波譜（波長由長到短）
// ===================================================================
GPAnim.define('N18', (() => {
    const { C, text, rrect, line, alpha } = GPAnim;
    const BANDS = [['無線電波', '#8e98a4', 0], ['微波', '#16968a', 1], ['紅外線', '#d63a2f', 2], ['可見光', 'rainbow', 3], ['紫外線', '#7b4fa6', 4], ['X 射線', '#2e74c0', 5], ['γ 射線', '#c2337a', 6]];
    const USE = ['廣播、手機通訊', '微波爐、衛星通訊', '遙控器、熱像儀', '眼睛看得見', '殺菌、曬傷', '醫學透視', '放射治療'];
    return {
        title: '電磁波譜：同樣是光速，波長差了十幾個數量級',
        cap: '• 所有電磁波在真空中速率都等於光速 c<br>• 由左到右：<b>波長越短、頻率越高</b>、光子能量越大<br>• 可見光只是其中很窄的一段<br>• 波長和障礙物大小差不多時容易繞射：無線電波能繞過大樓，可見光不行',
        duration: 14,
        height: w => Math.max(280, Math.min(330, w * 0.4)),
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 11.5 : 13, x0 = 16, x1 = W - 16, n = BANDS.length, bw = (x1 - x0) / n, y0 = 56;
            const k = Math.min(n - 1, Math.floor(t / 2)), u = (t % 2) / 2;
            BANDS.forEach(([nm, c], i) => {
                const x = x0 + i * bw; rrect(ctx, x + 2, y0, bw - 4, 30, 8);
                if (c === 'rainbow') { const g = ctx.createLinearGradient(x, 0, x + bw, 0); ['#d63a2f', '#e8d23a', '#2fb55a', '#3a56d6', '#7b2cbf'].forEach((cc, j) => g.addColorStop(j / 4, cc)); ctx.fillStyle = g; } else ctx.fillStyle = c;
                ctx.globalAlpha = i === k ? 1 : 0.35; ctx.fill(); ctx.globalAlpha = 1;
                text(ctx, nm, x + bw / 2, y0 + 15, { fs: fs - 1.5, w: 800, c: '#fff' });
            });
            text(ctx, '← 波長長、頻率低', x0, y0 + 46, { fs: fs - 1, c: C.sub, al: 'left' }); text(ctx, '波長短、頻率高 →', x1, y0 + 46, { fs: fs - 1, c: C.sub, al: 'right' });
            // 波形：用相對長度表示波長變短
            const lam = (x1 - x0) / (1.2 + k * 3.2), cy = y0 + 120, A = 34, col = BANDS[k][1] === 'rainbow' ? '#2fb55a' : BANDS[k][1];
            ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath();
            for (let x = x0; x <= x1; x += 1.5) { const y = cy - A * Math.sin(2 * Math.PI * (x - x0) / lam - t * 8); x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
            line(ctx, x0, cy, x1, cy, alpha(C.ink, 0.15), 1, [4, 5]);
            text(ctx, BANDS[k][0] + '：' + USE[k], W / 2, H - 22, { fs: fs + 1, w: 900, c: col === '#8e98a4' ? C.ink : col });
        },
    };
})());

// ===================================================================
// 必修 6-2：物質波（動量越小，波長越長，波動性越明顯）
// ===================================================================
GPAnim.define('N25', (() => {
    const { C, text, dot, alpha, line } = GPAnim;
    return {
        title: '物質波：電子看得到波動性，棒球看不到',
        cap: '• 運動中的物體都伴隨物質波；知道物體的<b>質量與速率</b>，就能決定它的波長<br>• 質量、速率越大，波長越短：棒球的波長小到無法測量（上面幾乎是一條直線）<br>• 電子質量極小 ⇒ 波長可以和原子間距相比，能觀察到繞射（1927 年電子繞射實驗證實）<br>• 這就是電子顯微鏡能看到極小結構的原因',
        duration: 6,
        height: w => Math.max(260, Math.min(300, w * 0.36)),
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, x0 = 20, x1 = W - 20, u = (t / 6);
            [[H * 0.3, '棒球（質量大 → 波長極短）', C.orange, 15, 1.2, 0.6], [H * 0.72, '電子（質量極小 → 波長明顯）', C.blue, 6, 34, 60]].forEach(([cy, n, c, r, A, lam]) => {
                const px = x0 + 40 + u * (x1 - x0 - 80);
                ctx.save(); ctx.strokeStyle = alpha(c, 0.8); ctx.lineWidth = 2.4; ctx.beginPath();
                for (let x = px - 160; x <= px + 160; x += 1) { const env = Math.exp(-Math.pow((x - px) / 90, 2)); const y = cy - A * env * Math.sin(2 * Math.PI * (x - px) / Math.max(1.5, lam) - t * 6); x === px - 160 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
                ctx.stroke(); ctx.restore();
                dot(ctx, px, cy, r, c, true);
                text(ctx, n, x0, cy - 46, { fs, w: 900, c, al: 'left' });
            });
            line(ctx, x0, H / 2, x1, H / 2, alpha(C.ink, 0.12), 1, [4, 5]);
        },
    };
})());

// ===================================================================
// 必修 5-3：能量轉換與退化（每轉一次，一部分變成無法利用的熱）
// ===================================================================
GPAnim.define('N12', (() => {
    const { C, text, rrect, dot, alpha, arrow } = GPAnim;
    const ST = [['燃料化學能', 100, C.purple], ['發電廠：電能', 38, C.blue], ['輸電到家', 35, C.teal], ['燈泡：光', 32, C.orange]];
    return {
        title: '能量退化：每轉換一次，就有一部分變成廢熱',
        cap: '• 能量轉換時總量守恆，但每一步都有一部分變成<b>無法再利用的熱</b>（往下流走的橘點）<br>• 火力發電：燃料的化學能只有約 4 成變成電能，大部分在發電廠就成了廢熱<br>• 用 LED 取代白熾燈、減少轉換次數，都是在減少能量退化<br>• 數字為示意（LED 燈）',
        duration: 8,
        height: w => w < 620 ? 380 : 300,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 11.5 : 13, n = ST.length, gap = (W - 40) / n, y = 70, bh = 46;
            ST.forEach(([nm, v, c], i) => {
                const x = 20 + i * gap, w = gap - 34;
                rrect(ctx, x, y, w, bh, 12); ctx.fillStyle = alpha(c, 0.14); ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke();
                text(ctx, nm, x + w / 2, y + 16, { fs: fs - 1, w: 800, c }); text(ctx, v + '%', x + w / 2, y + 34, { fs, w: 900, c: C.ink });
                if (i < n - 1) {
                    arrow(ctx, x + w + 2, y + bh / 2, x + gap - 2, y + bh / 2, c, 2.5);
                    const loss = v - ST[i + 1][1];
                    for (let k = 0; k < Math.ceil(loss / 6) + 1; k++) { const u = ((t * 0.5 + k / (loss / 6 + 1)) % 1); dot(ctx, x + w + 14 + 6 * Math.sin(k + t * 2), y + bh + 10 + u * (H - y - bh - 70), 4, alpha(C.orange, 1 - u)); }
                    text(ctx, '廢熱 ' + loss + '%', x + w + 14, H - 40, { fs: fs - 1.5, w: 800, c: C.orange });
                }
                for (let k = 0; k < 5; k++) { const u = ((t * 0.35 + k / 5) % 1); dot(ctx, x + u * w, y - 12, 3.5, alpha(c, 0.7)); }
            });
            text(ctx, '最後真正變成光的只有約 32%', W / 2, 26, { fs: fs + 1, w: 900, c: C.ink });
        },
    };
})());

// ===================================================================
// 必修 3-3：重力場強度隨距離平方反比遞減
// ===================================================================
GPAnim.define('N08', (() => {
    const { C, text, dot, alpha, axes, curve, arrow, line } = GPAnim;
    return {
        title: '重力場：離地心越遠，越弱（∝ 1／r²）',
        cap: '• 重力場方向恆指向地心；強度 g ＝ GM／r²<br>• 距離（從地心算）變 2 倍 ⇒ 重力場剩 1／4；變 3 倍 ⇒ 剩 1／9<br>• 拖曳或播放：看衛星位置的箭頭長度與右圖對應的點<br>• 太空站裡的人仍受重力（約地表的 9 成），失重是因為一起在自由落體',
        duration: 8,
        height: w => w < 620 ? 520 : 300,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, sw = stacked ? W : W * 0.5, sh = stacked ? 260 : H;
            const R = Math.min(sw, sh) * 0.13, ex = 20 + R, ey = sh / 2, rr = 1 + 3 * (0.5 - 0.5 * Math.cos(t / 8 * 2 * Math.PI));
            const g0 = ctx.createRadialGradient(ex - R / 3, ey - R / 3, 2, ex, ey, R); g0.addColorStop(0, '#9fd3ff'); g0.addColorStop(1, '#2e74c0');
            ctx.fillStyle = g0; ctx.beginPath(); ctx.arc(ex, ey, R, 0, 7); ctx.fill(); text(ctx, '地球', ex, ey, { fs: fs - 1, w: 800, c: '#fff' });
            const scale = (sw - ex - 40) / 4, sx = ex + rr * scale * (R / scale) + (rr - 1) * (scale - R / 1) ;
            const px = ex + R + (rr - 1) * ((sw - ex - R - 40) / 3);
            [2, 3, 4].forEach(k => { const x = ex + R + (k - 1) * ((sw - ex - R - 40) / 3); line(ctx, x, ey - 50, x, ey + 50, alpha(C.ink, 0.12), 1, [3, 4]); text(ctx, k + 'R', x, ey + 64, { fs: fs - 2.5, c: C.sub }); });
            text(ctx, 'R', ex + R, ey + 64, { fs: fs - 2.5, c: C.sub });
            dot(ctx, px, ey, 8, C.orange, true);
            arrow(ctx, px, ey - 2, px - 70 / (rr * rr), ey - 2, C.red, 3.2);
            text(ctx, 'g ＝ ' + (9.8 / (rr * rr)).toFixed(2) + ' m/s²', px, ey - 26, { fs: fs - 1, w: 800, c: C.red });
            const gx = stacked ? 8 : sw + 8, gy = stacked ? sh + 8 : 10, gw = stacked ? W - 16 : W - sw - 16, gh = stacked ? H - sh - 16 : H - 20;
            const A = axes(ctx, { x: gx, y: gy, w: gw, h: gh, xmax: 4, ymin: 0, ymax: 10, xl: 'r（地球半徑 R 的倍數）', yl: 'g (m/s²)', title: 'g–r 圖', xt: [0, 1, 2, 3, 4], yt: [0, 2.45, 4.9, 9.8], fs });
            curve(ctx, r => 9.8 / (r * r), 1, 4, A.X, A.Y, C.blue, 3);
            dot(ctx, A.X(rr), A.Y(9.8 / (rr * rr)), 6, C.orange, true);
        },
    };
})());

// ===================================================================
// 必修 2-3：庫侖力隨距離平方反比（靜電力 F–r）
// ===================================================================
GPAnim.define('N19', (() => {
    const { C, text, dot, alpha, axes, curve, arrow } = GPAnim;
    return {
        title: '靜電力：距離變 2 倍，力變 1／4',
        cap: '• 兩電荷之間的靜電力 F ＝ k q₁q₂／r²，與距離平方成反比<br>• 異性電相吸、同性電相斥，兩邊受力大小相等、方向相反<br>• 看左邊的箭頭長度和右圖的點：越靠近，力急速變大<br>• 原子中電子和原子核之間的吸引力，就是靜電力',
        duration: 8,
        height: w => w < 620 ? 500 : 300,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, sw = stacked ? W : W * 0.5, sh = stacked ? 240 : H;
            const r = 1 + 3 * (0.5 - 0.5 * Math.cos(t / 8 * 2 * Math.PI)), cy = sh / 2, unit = (sw - 100) / 4.4;
            const x1 = 40, x2 = x1 + r * unit;
            dot(ctx, x1, cy, 18, C.red); text(ctx, '+', x1, cy, { fs: 18, w: 900, c: '#fff' });
            dot(ctx, x2, cy, 13, C.blue); text(ctx, '−', x2, cy, { fs: 18, w: 900, c: '#fff' });
            const F = 1 / (r * r), L = 80 * F;
            arrow(ctx, x1 + 22, cy - 30, x1 + 22 + L, cy - 30, C.red, 3); arrow(ctx, x2 - 16, cy - 30, x2 - 16 - L, cy - 30, C.blue, 3);
            text(ctx, 'r ＝ ' + r.toFixed(1) + '　F ＝ ' + F.toFixed(2) + ' F₀', 20, 22, { fs, w: 900, al: 'left' });
            const gx = stacked ? 8 : sw + 8, gy = stacked ? sh + 8 : 10, gw = stacked ? W - 16 : W - sw - 16, gh = stacked ? H - sh - 16 : H - 20;
            const A = axes(ctx, { x: gx, y: gy, w: gw, h: gh, xmax: 4, ymin: 0, ymax: 1.1, xl: 'r（倍數）', yl: 'F（以 r＝1 時為 1）', title: 'F–r 圖', xt: [0, 1, 2, 3, 4], yt: [0, 0.25, 0.5, 1], fs });
            curve(ctx, x => 1 / (x * x), 1, 4, A.X, A.Y, C.purple, 3);
            dot(ctx, A.X(r), A.Y(F), 6, C.orange, true);
        },
    };
})());

// ===================================================================
// 必修 3-3：行星逆行（地球追過火星，從地球看火星在星空中倒退）
// ===================================================================
GPAnim.define('Retro', (() => {
    const { C, text, dot, alpha, line } = GPAnim;
    const T = 12, wE = 2 * Math.PI / 20, wM = wE / 1.88;   // 只看「追過」前後約 4 個月的那一段
    return {
        title: '日心說解釋行星逆行：地球追過火星',
        cap: '• 地球公轉比火星快，會從內圈「追過」火星<br>• 從地球望向火星，把它投影到遠方星空（上方的帶狀區）：大部分時間往東走，追過時看起來<b>往回退</b>，畫出一個小折返<br>• 地心說要用「本輪」才能解釋；日心說很自然就說明了逆行',
        duration: T,
        height: w => Math.max(380, Math.min(460, w * 0.55)),
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, cx = W / 2, cy = H * 0.66, rE = Math.min(W, H) * 0.15, rM = rE * 1.52, sky = 76;
            ctx.fillStyle = '#1f2433'; ctx.fillRect(0, 0, W, sky + 30);
            for (let i = 0; i < 60; i++) dot(ctx, (i * 97) % W, 8 + (i * 53) % (sky + 14), 1.2, alpha('#ffffff', 0.7));
            text(ctx, '遠方星空（從地球看到的火星位置）', 12, sky + 20, { fs: fs - 2, c: '#cfd6e6', al: 'left' });
            ctx.save(); ctx.strokeStyle = '#d8cfc2'; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.arc(cx, cy, rE, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, rM, 0, 7); ctx.stroke(); ctx.restore();
            dot(ctx, cx, cy, 12, C.yellow); text(ctx, '太陽', cx, cy + 24, { fs: fs - 2, c: C.orange, w: 800 });
            const ph0 = -Math.PI / 2 - wE * T / 2, pm0 = -Math.PI / 2 - wM * T / 2;
            const E = tt => [cx + rE * Math.cos(ph0 + wE * tt), cy + rE * Math.sin(ph0 + wE * tt)];
            const M = tt => [cx + rM * Math.cos(pm0 + wM * tt), cy + rM * Math.sin(pm0 + wM * tt)];
            const ang = tt => { const e = E(tt), m = M(tt); return Math.atan2(m[1] - e[1], m[0] - e[0]); };
            let lo = 9, hi = -9; for (let i = 0; i <= 60; i++) { const v = ang(T * i / 60); lo = Math.min(lo, v); hi = Math.max(hi, v); }
            const proj = tt => W * 0.08 + (ang(tt) - lo) / (hi - lo) * W * 0.84;
            ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, sky + 30); ctx.clip(); ctx.strokeStyle = C.red; ctx.lineWidth = 3; ctx.beginPath();
            for (let i = 0; i <= 160; i++) { const tt = t * i / 160, x = proj(tt), y = 14 + 60 * (tt / T); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.restore();
            const e = E(t), m = M(t), px = proj(t);
            line(ctx, e[0], e[1], e[0] + (m[0] - e[0]) * 6, e[1] + (m[1] - e[1]) * 6, alpha('#e0453a', 0.45), 1.4, [5, 4]);
            dot(ctx, e[0], e[1], 8, C.blue, true); text(ctx, '地球', e[0], e[1] + 18, { fs: fs - 2, c: C.blue, w: 800 });
            dot(ctx, m[0], m[1], 7, C.red, true); text(ctx, '火星', m[0], m[1] - 16, { fs: fs - 2, c: C.red, w: 800 });
            if (px > 0 && px < W) dot(ctx, px, 14 + 60 * (t / T), 5, C.red, true);
        },
    };
})());

GPAnim.replace('diagN23', 'N23', () => diagN23_applications());
GPAnim.replace('diagN24', 'N24');
GPAnim.replace('diagN26', 'N26');
GPAnim.replace('diagN28', 'N28');
GPAnim.replace('diagN18', 'N18');
GPAnim.replace('diagN25', 'N25');
GPAnim.replace('diagN12', 'N12');
GPAnim.replace('diagN08', 'N08');
GPAnim.replace('diagN19', 'N19', () => diagN19_fieldLines());
GPAnim.replace('diagN07_retrograde', 'Retro');

// ===================================================================
// 必修 1-2：基本量 vs 導出量（導出量由基本量相乘除組成）
// ===================================================================
GPAnim.define('N01', (() => {
    const { C, text, rrect, alpha, arrow } = GPAnim;
    const BASE = [['長度', 'm'], ['質量', 'kg'], ['時間', 's'], ['電流', 'A'], ['溫度', 'K'], ['物質量', 'mol'], ['發光強度', 'cd']];
    const DER = [['速度', 'm/s', '長度 ÷ 時間', [0, 2]], ['力 N（牛頓）', 'kg·m/s²', 'F ＝ ma：質量 × 長度 ÷ 時間²', [1, 0, 2]], ['能量 J（焦耳）', 'kg·m²/s²', 'W ＝ Fd：力 × 長度', [1, 0, 2]], ['電荷 C（庫侖）', 'A·s', 'q ＝ It：電流 × 時間', [3, 2]], ['電壓 V（伏特）', 'kg·m²/(s³·A)', 'V ＝ W／q：能量 ÷ 電荷', [1, 0, 2, 3]]];
    const T = DER.length * 2.4;
    return {
        title: '基本量 vs 導出量：導出量都是基本量拼出來的',
        cap: '• SI 基本量只有 <b>7 個</b>（上排），其餘全是導出量<br>• 牛頓 N、焦耳 J、庫侖 C、伏特 V 都<b>不是</b>基本單位，是由基本單位相乘除組成<br>• 遇到陌生的單位或常數：找一條含它的公式移項，就能拆成基本單位（例：h ＝ E／f ⇒ J·s ＝ kg·m²/s）',
        duration: T,
        height: w => w < 620 ? 330 : 280,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 11 : 13, k = Math.min(DER.length - 1, Math.floor(t / 2.4)), u = (t % 2.4) / 2.4, d = DER[k];
            const bw = (W - 32) / 7;
            text(ctx, '7 個基本量（SI）', 16, 18, { fs, w: 900, c: C.blue, al: 'left' });
            BASE.forEach(([n, s], i) => {
                const x = 16 + i * bw, on = d[3].includes(i);
                rrect(ctx, x + 3, 32, bw - 6, 56, 12); ctx.fillStyle = on ? C.blue : alpha(C.blue, 0.1); ctx.fill();
                text(ctx, n, x + bw / 2, 50, { fs: fs - 1.5, w: 800, c: on ? '#fff' : C.blue }); text(ctx, s, x + bw / 2, 72, { fs: fs + 1, w: 900, c: on ? '#fff' : C.blue });
                if (on && u > 0.15) arrow(ctx, x + bw / 2, 92, W / 2 + (x + bw / 2 - W / 2) * (1 - Math.min(1, (u - 0.15) * 3)) * 0.4, H - 104, alpha(C.blue, 0.5), 2);
            });
            const y = H - 96; rrect(ctx, W / 2 - 190, y, 380, 76, 18); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 2.5; ctx.stroke();
            text(ctx, '導出量：' + d[0], W / 2, y + 20, { fs: fs + 1, w: 900, c: C.red });
            text(ctx, d[2], W / 2, y + 42, { fs: fs - 1, c: C.sub });
            text(ctx, '＝ ' + d[1], W / 2, y + 62, { fs: fs + 1, w: 900, c: C.ink });
        },
    };
})());

// ===================================================================
// 必修 1-2：自然界的尺度（對數座標上一路縮放）
// ===================================================================
GPAnim.define('N02', (() => {
    const { C, text, line, dot, alpha, rrect } = GPAnim;
    const M = [[-15, '原子核'], [-10, '原子'], [-7, '病毒'], [-5, '細胞'], [0, '人'], [7, '地球'], [11, '日地距離'], [21, '銀河系'], [26, '可觀測宇宙']];
    const sup = e => String(e).replace('-', '⁻').replace(/[0-9]/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
    const T = 12, lo = -15, hi = 26;
    return {
        title: '自然界的尺度：從原子核到可觀測宇宙，相差 41 個數量級',
        cap: '• 這條軸是<b>對數座標</b>：每往右一格，長度變成 10 倍<br>• 原子 10⁻¹⁰ m、原子核 10⁻¹⁵ m：原子核比原子小 10 萬倍<br>• 估數量級看係數有沒有超過 <b>√10 ≈ 3.16</b>：4.5×10⁸ 的數量級是 10⁹，不是 10⁸<br>• 橘色直線掃過整條軸，上方顯示目前的尺度和最接近的物體',
        duration: T,
        height: w => Math.max(240, Math.min(290, w * 0.34)),
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 11 : 13, x0 = 24, x1 = W - 24, y = H - 70, P = e => x0 + (e - lo) / (hi - lo) * (x1 - x0);
            const e = lo + (hi - lo) * (0.5 - 0.5 * Math.cos(t / T * 2 * Math.PI));
            line(ctx, x0, y, x1, y, C.ink, 2);
            for (let k = lo; k <= hi; k++) { const big = k % 5 === 0; line(ctx, P(k), y - (big ? 6 : 3), P(k), y + (big ? 6 : 3), C.axis, big ? 1.4 : 1); if (big) text(ctx, '10' + sup(k), P(k), y + 20, { fs: fs - 2, c: C.sub }); }
            text(ctx, '公尺（m）', x1, y + 40, { fs: fs - 2, c: C.sub, al: 'right' });
            M.forEach(([k, n], i) => { const near = Math.abs(k - e) < 1.6; dot(ctx, P(k), y, near ? 7 : 4.5, near ? C.orange : C.purple); text(ctx, n, P(k), y - (i % 2 ? 22 : 38), { fs: fs - (near ? 0 : 2), w: near ? 900 : 600, c: near ? C.orange : C.sub }); });
            rrect(ctx, P(e) - 2, 16, 4, y - 16, 2); ctx.fillStyle = alpha(C.orange, 0.5); ctx.fill();
            const ex = Math.round(e); text(ctx, '目前尺度 ≈ 10' + sup(ex) + ' m', 16, 20, { fs: fs + 1, w: 900, c: C.orange, al: 'left' });
            const nb = M.reduce((b, m) => Math.abs(m[0] - e) < Math.abs(b[0] - e) ? m : b, M[0]);
            text(ctx, '最接近：' + nb[1] + '（約 10' + sup(nb[0]) + ' m）', 16, 44, { fs, w: 700, c: C.ink, al: 'left' });
        },
    };
})());

// ===================================================================
// 必修 2-3：電力線（放射狀、不閉合）vs 磁力線（閉合迴圈）
// ===================================================================
GPAnim.define('FieldLines', (() => {
    const { C, text, dot, alpha, rrect } = GPAnim;
    return {
        title: '電力線 vs 磁力線：一個放射出去，一個繞回來',
        cap: '• 單一<b>正電荷</b>的電力線從電荷向外放射，延伸到無限遠，<b>不會閉合</b><br>• <b>磁鐵</b>的磁力線是封閉迴圈：外部由 N 極出發回到 S 極，內部由 S 回到 N<br>• 線上流動的小點表示方向；線越密的地方，場越強',
        duration: 6,
        height: w => w < 620 ? 520 : 300,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, pw = stacked ? W - 16 : (W - 28) / 2, ph = stacked ? (H - 28) / 2 : H - 16;
            const panes = [[8, 8], stacked ? [8, 20 + ph] : [20 + pw, 8]];
            // 正電荷
            let [x, y] = panes[0], cx = x + pw / 2, cy = y + ph / 2 + 8, R = Math.min(pw, ph) / 2 - 16;
            rrect(ctx, x, y, pw, ph, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#ebe3d7'; ctx.stroke();
            text(ctx, '正電荷的電力線', x + 12, y + 16, { fs, w: 900, c: C.red, al: 'left' });
            for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * Math.PI; ctx.save(); ctx.strokeStyle = alpha(C.red, 0.5); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(cx + 18 * Math.cos(a), cy + 18 * Math.sin(a)); ctx.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); ctx.stroke(); ctx.restore();
                for (let k = 0; k < 3; k++) { const r = 20 + ((t * 0.35 + k / 3) % 1) * (R - 20); dot(ctx, cx + r * Math.cos(a), cy + r * Math.sin(a), 2.6, C.red); } }
            dot(ctx, cx, cy, 16, C.red); text(ctx, '+', cx, cy, { fs: 20, w: 900, c: '#fff' });
            // 磁鐵（偶極場線 r = L sin²θ）
            [x, y] = panes[1]; cx = x + pw / 2; cy = y + ph / 2 + 8;
            rrect(ctx, x, y, pw, ph, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#ebe3d7'; ctx.stroke();
            text(ctx, '磁鐵的磁力線', x + 12, y + 16, { fs, w: 900, c: C.blue, al: 'left' });
            const sc = Math.min(pw, ph) * 0.42;
            [0.35, 0.55, 0.8, 1.1].forEach((L, j) => [1, -1].forEach(side => {
                const pts = []; for (let i = 0; i <= 80; i++) { const th = 0.12 + (Math.PI - 0.24) * i / 80, r = L * Math.sin(th) ** 2; pts.push([cx + sc * r * Math.cos(th) * -1 * -1, cy - side * sc * r * Math.sin(th)]); }
                // 讓線從 N（右）出發繞到 S（左）：th 小 → 靠近右端
                const P2 = pts.map(([px, py]) => [cx + (px - cx), py]);
                ctx.save(); ctx.strokeStyle = alpha(C.blue, 0.45); ctx.lineWidth = 1.8; ctx.beginPath(); P2.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); ctx.restore();
                for (let k = 0; k < 2; k++) { const q = P2[Math.floor(((t * 0.25 + k / 2 + j * 0.13) % 1) * 80)]; dot(ctx, q[0], q[1], 2.6, C.blue); }
            }));
            const mw = sc * 0.62;
            rrect(ctx, cx - mw, cy - 12, mw, 24, 4); ctx.fillStyle = C.blue; ctx.fill(); rrect(ctx, cx, cy - 12, mw, 24, 4); ctx.fillStyle = C.red; ctx.fill();
            text(ctx, 'S', cx - mw / 2, cy, { fs, w: 900, c: '#fff' }); text(ctx, 'N', cx + mw / 2, cy, { fs, w: 900, c: '#fff' });
            for (let k = 0; k < 3; k++) { const u = (t * 0.25 + k / 3) % 1; dot(ctx, cx - mw + u * 2 * mw, cy, 2.6, '#fff'); }
            text(ctx, '外部 N → S，內部 S → N', cx, y + ph - 14, { fs: fs - 2, c: C.sub });
        },
    };
})());

// ===================================================================
// 必修 2-3：四大基本交互作用
// ===================================================================
GPAnim.define('N27', (() => {
    const { C, text, rrect, alpha, dot, line } = GPAnim;
    const F = [['強力', 2, '約 10⁻¹⁵ m（短程）', '把夸克綁成質子、中子，並穩住原子核', C.red], ['電磁力', 0, '無限遠（長程）', '化學鍵、摩擦力、正向力等日常接觸力', C.blue], ['弱力', -13, '約 10⁻¹⁸ m（極短程）', '造成 β 衰變', C.orange], ['重力', -38, '無限遠（長程）', '天體運行；微觀可忽略，宏觀主導', C.green]];
    const T = 8;
    return {
        title: '四大基本交互作用：強度、範圍和負責的事',
        cap: '• 相對強度（以電磁力為 1）：強力 10² ＞ 電磁力 1 ＞ 弱力 10⁻¹³ ＞ 重力 10⁻³⁸<br>• 強力、弱力只在原子核內的極短距離作用；電磁力、重力是長程力<br>• 重力雖然最弱，但只會相吸、而且天體質量極大，所以主導宇宙的大尺度結構',
        duration: T,
        height: w => w < 620 ? 380 : 300,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 11.5 : 13, k = Math.floor(t / 2) % 4, rowH = (H - 40) / 4, bx = W < 620 ? 70 : 90, bw = W < 620 ? W * 0.3 : W * 0.32;
            text(ctx, '相對強度（對數尺度）', bx, 16, { fs: fs - 2, c: C.sub, al: 'left' });
            F.forEach(([n, e, r, job, c], i) => {
                const y = 32 + i * rowH, on = i === k, len = bw * (e + 40) / 42;
                if (on) { rrect(ctx, 6, y - 2, W - 12, rowH - 4, 12); ctx.fillStyle = alpha(c, 0.08); ctx.fill(); }
                text(ctx, n, 16, y + rowH / 2 - 2, { fs: fs + 1, w: 900, c, al: 'left' });
                rrect(ctx, bx, y + rowH / 2 - 10, bw, 18, 9); ctx.fillStyle = alpha(c, 0.1); ctx.fill();
                rrect(ctx, bx, y + rowH / 2 - 10, Math.max(14, len * (on ? Math.min(1, (t % 2) * 1.5) : 1)), 18, 9); ctx.fillStyle = c; ctx.fill();
                text(ctx, '10' + String(e).replace('-', '⁻').replace(/[0-9]/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]), bx + bw + 8, y + rowH / 2 - 1, { fs: fs - 1, w: 800, c, al: 'left' });
                const tx = bx + bw + 60;
                text(ctx, r, tx, y + rowH / 2 - 10, { fs: fs - 1.5, w: 700, c: C.ink, al: 'left' });
                text(ctx, job, tx, y + rowH / 2 + 10, { fs: fs - 2, c: C.sub, al: 'left' });
            });
        },
    };
})());

// ===================================================================
// 必修 4-4：光的本質之爭——干涉的「暗紋」決定勝負
// ===================================================================
GPAnim.define('LightHistory', (() => {
    const { C, text, rrect, alpha, dot, line } = GPAnim;
    const T = 9;
    return {
        title: '光是粒子還是波？雙狹縫的「暗紋」決定勝負',
        cap: '• 牛頓<b>微粒說</b>、惠更斯<b>波動說</b>都能解釋光的直進與反射，長期難分勝負<br>• 決勝點：兩道光疊在一起，有些地方反而<b>變暗</b>（干涉暗紋）<br>• 粒子只會越疊越多、不可能互相抵消 ⇒ 只有波動說解釋得通（楊氏雙狹縫實驗）<br>• 之後光電效應又顯示光有粒子性——光具有「波粒二象性」（必修 6-3）',
        duration: T,
        height: w => w < 620 ? 460 : 280,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, pw = stacked ? W - 16 : (W - 28) / 2, ph = stacked ? (H - 28) / 2 : H - 16;
            [[8, 8, '微粒說：粒子疊加', C.orange, 0], stacked ? [8, 20 + ph, '波動說：波會互相抵消', C.blue, 1] : [20 + pw, 8, '波動說：波會互相抵消', C.blue, 1]].forEach(([x, y, n, c, wave]) => {
                rrect(ctx, x, y, pw, ph, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = alpha(c, 0.6); ctx.lineWidth = 2; ctx.stroke();
                text(ctx, n, x + 12, y + 16, { fs, w: 900, c, al: 'left' });
                const sx = x + pw - 46, top = y + 34, bot = y + ph - 12, wx = x + 40;
                ctx.fillStyle = '#5b524a'; ctx.fillRect(wx, top, 5, bot - top); ctx.fillStyle = '#fff'; const s1 = (top + bot) / 2 - 18, s2 = (top + bot) / 2 + 18; ctx.fillRect(wx, s1 - 4, 5, 8); ctx.fillRect(wx, s2 - 4, 5, 8);
                rrect(ctx, sx, top, 30, bot - top, 6); ctx.fillStyle = '#26211d'; ctx.fill();
                for (let yy = top + 2; yy < bot - 2; yy += 2) {
                    let I;
                    if (wave) { const L = sx - wx, r1 = Math.hypot(L, yy - s1), r2 = Math.hypot(L, yy - s2); I = Math.cos(Math.PI * (r1 - r2) / 9) ** 2; }
                    else { I = Math.exp(-((yy - s1) ** 2) / 220) + Math.exp(-((yy - s2) ** 2) / 220); }
                    ctx.fillStyle = 'rgba(255,230,140,' + Math.min(1, I * Math.min(1, t / 3)).toFixed(3) + ')'; ctx.fillRect(sx + 3, yy, 24, 2);
                }
                if (!wave) for (let k = 0; k < 10; k++) { const u = (t * 0.6 + k / 10) % 1, s = k % 2 ? s1 : s2, yy = s + (k % 3 - 1) * 6 * u; dot(ctx, wx + 6 + u * (sx - wx - 8), yy, 3, c); }
                else for (let k = 0; k < 6; k++) { const r = ((t * 0.5 + k / 6) % 1) * (sx - wx - 8); [s1, s2].forEach(s => { ctx.save(); ctx.strokeStyle = alpha(c, 0.5 * (1 - r / (sx - wx))); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(wx + 5, s, r, -1.1, 1.1); ctx.stroke(); ctx.restore(); }); }
                text(ctx, wave ? '亮暗相間 ✔ 和實驗一樣' : '只有兩條亮帶 ✘', x + pw / 2 - 10, bot - 8, { fs: fs - 2, w: 800, c: wave ? C.green : C.red });
            });
        },
    };
})());

// ===================================================================
// 必修 6-1：光電效應的生活應用
// ===================================================================
GPAnim.define('N23app', (() => {
    const { C, text, rrect, alpha, dot, line } = GPAnim;
    const T = 6;
    return {
        title: '光電效應的生活應用：光子打出電子 → 變成電訊號',
        cap: '共同機制：<b>光子打出電子 → 形成電訊號</b><br>• 太陽能板：光能 → 電能<br>• 相機感光元件（CCD／CMOS）：光的強弱 → 電訊號 → 影像<br>• 光電開關（自動門、路燈）：光被擋住、電流消失 → 觸發動作',
        duration: T,
        height: w => w < 620 ? 540 : 260,
        draw(ctx, W, H, t) {
            const fs = W < 620 ? 12 : 13.5, stacked = W < 620, gap = 12, pw = stacked ? W - 16 : (W - 16 - 2 * gap) / 3, ph = stacked ? (H - 16 - 2 * gap) / 3 : H - 16;
            const P = i => stacked ? [8, 8 + i * (ph + gap)] : [8 + i * (pw + gap), 8];
            const photons = (x0, y0, x1, y1, n, on) => { if (!on) return; for (let k = 0; k < n; k++) { const u = (t * 0.8 + k / n) % 1; ctx.save(); ctx.strokeStyle = C.orange; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 10; i++) { const xx = x0 + (x1 - x0) * u + i * 1.6, yy = y0 + (y1 - y0) * u + 3 * Math.sin(i); i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke(); ctx.restore(); } };
            // 太陽能板
            let [x, y] = P(0); rrect(ctx, x, y, pw, ph, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#ebe3d7'; ctx.stroke();
            text(ctx, '太陽能板', x + 12, y + 16, { fs, w: 900, al: 'left' });
            dot(ctx, x + 30, y + 44, 14, C.yellow);
            rrect(ctx, x + pw * 0.3, y + ph * 0.55, pw * 0.6, 18, 4); ctx.fillStyle = '#2e4a7a'; ctx.fill();
            photons(x + 40, y + 50, x + pw * 0.5, y + ph * 0.55, 4, true);
            const bulbOn = 0.6 + 0.4 * Math.sin(t * 4); dot(ctx, x + pw * 0.75, y + ph * 0.35, 12, alpha(C.yellow, bulbOn)); text(ctx, '電燈亮', x + pw * 0.75, y + ph * 0.35 + 22, { fs: fs - 2.5, c: C.sub });
            // 感光元件
            [x, y] = P(1); rrect(ctx, x, y, pw, ph, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#ebe3d7'; ctx.stroke();
            text(ctx, '相機感光元件', x + 12, y + 16, { fs, w: 900, al: 'left' });
            const gx = x + pw / 2 - 48, gy = y + ph / 2 - 30;
            for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const v = 0.5 + 0.5 * Math.sin(i * 0.9 + j * 1.3 + t * 1.5); ctx.fillStyle = 'rgba(46,116,192,' + v.toFixed(2) + ')'; ctx.fillRect(gx + i * 16, gy + j * 16, 14, 14); }
            text(ctx, '每格依光的強弱產生不同電訊號', x + pw / 2, y + ph - 16, { fs: fs - 2.5, c: C.sub });
            // 光電開關
            [x, y] = P(2); rrect(ctx, x, y, pw, ph, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#ebe3d7'; ctx.stroke();
            text(ctx, '光電開關（自動門）', x + 12, y + 16, { fs, w: 900, al: 'left' });
            const blocked = (t % T) > 3, by = y + ph / 2;
            rrect(ctx, x + 14, by - 14, 16, 28, 4); ctx.fillStyle = '#8e98a4'; ctx.fill(); rrect(ctx, x + pw - 30, by - 14, 16, 28, 4); ctx.fill();
            const px = x + pw / 2 + (blocked ? 0 : 60) - 10;
            if (!blocked) line(ctx, x + 30, by, x + pw - 30, by, alpha(C.red, 0.7), 2.5); else { line(ctx, x + 30, by, px - 6, by, alpha(C.red, 0.7), 2.5); }
            dot(ctx, px, by - 24, 8, '#c49a6c'); rrect(ctx, px - 8, by - 16, 16, 40, 6); ctx.fillStyle = '#c49a6c'; ctx.fill();
            text(ctx, blocked ? '光被擋住 → 電流消失 → 開門！' : '有光 → 有電流', x + pw / 2, y + ph - 16, { fs: fs - 2, w: 800, c: blocked ? C.red : C.green });
        },
    };
})());

GPAnim.replace('diagN01', 'N01');
GPAnim.replace('diagN02', 'N02');
GPAnim.replace('diagN19_fieldLines', 'FieldLines');
GPAnim.replace('diagN27', 'N27');
GPAnim.replace('diagLightHistory', 'LightHistory');
GPAnim.replace('diagN23_applications', 'N23app');
