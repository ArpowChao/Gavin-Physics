/*
 * cert.js：學習認證書（#cert）。登入練習帳號後，把這個帳號學完的主題畫成 A4 橫式圖片：第一張是證書，後面列出每個主題學到的重點。
 * 全部在瀏覽器裡用 canvas 畫，不上傳；姓名和班級只印在圖上，不儲存。PDF 是把同樣的圖片包起來，不依賴外部程式庫。
 */
(function () {
  const { $, esc, icon, store } = WL, W = 2480, H = 1754, F = '"WL Sans","PingFang TC","Microsoft JhengHei","Noto Sans TC",sans-serif', MF = '"Cambria Math","STIX Two Math",Cambria,"Times New Roman",serif';
  const INK = '#1F2547', MUT = '#5B628A', BR = '#5446DC', OR = '#FF793F', YE = '#FFC53A', PALE = '#EEECFD', RED = '#D8432F';
  const nameOf = L => WL.spotName ? WL.spotName(L.id) : L.chapter.replace(/^[\d\-・ ]+/, '');

  /** 學完「一步步學」才算一個主題 */
  const learned = () => {
    const K = WL.COURSE, mk = L => ({ L, s: WL.stars(L) }), a = WL.lessons.map(mk).filter(x => x.s[0]), b = (WL.lessons2 || []).map(mk).filter(x => x.s[0]), G = [];
    (K.chapters || [K.name]).forEach((c, k) => { const own = a.concat(b).filter(x => !K.chapters || x.L.ch === k + 1); if (own.length) G.push({ t: c, no: K.chapters ? k + 1 : 0, own }); });
    const q = Object.values(store.get().quiz);
    return { G, n: a.length, all: WL.lessons.length, n2: b.length, stars: WL.lessons.reduce((t, L) => t + WL.stars(L).filter(Boolean).length, 0), op: WL.lessons.filter(L => store.level(L.id).op).length, first: q.filter(x => x.first).length, q: q.length };
  };

  // ---------- 小型排版：把 WL.tex 的 HTML 變成一個個可以畫在 canvas 上的方塊 ----------
  const tw = (g, f, s) => { g.font = f; return g.measureText(s).width; };
  function boxes(g, node, z, st) {
    const out = [], fnt = it => `${it ? 'italic 500' : '500'} ${it ? z * 1.080 : z}px ${it ? MF : F}`;
    node.childNodes.forEach(n => {
      if (n.nodeType === 3) {
        const it = st.it, f = fnt(it);
        (it || st.one ? [n.data] : n.data.match(/[A-Za-z0-9.,\u2212+%°/–-]+|\s|[^]/g) || []).forEach(s => { const w = tw(g, f, s); out.push({ w, s, d: (x, y) => { g.font = f; g.fillText(s, x, y); } }); }); return;
      }
      const c = n.className, tag = n.tagName;
      if (c === 'fr') {
        const [a, b] = [...n.children].map(k => boxes(g, k, z * .74, { one: 1 })), wa = sum(a), wb = sum(b), w = Math.max(wa, wb) + z * .24;
        out.push({ w, tall: 1, d: (x, y) => { line(a, x + (w - wa) / 2, y - z * .56); line(b, x + (w - wb) / 2, y + z * .42); g.fillRect(x + z * .06, y - z * .37, w - z * .12, Math.max(2, z * .055)); } });
      } else if (c === 'sq') {
        const k = boxes(g, n.children[0], z, { one: 1 }), w = sum(k), t = k.some(q => q.tall), up = t ? 1.300 : .92, dn = t ? .62 : .12, r = z * .5;
        out.push({ w: w + r + z * .1, tall: t, d: (x, y) => { line(k, x + r, y); g.beginPath(); g.moveTo(x, y - z * .3); g.lineTo(x + r * .3, y - z * .38); g.lineTo(x + r * .6, y + z * dn); g.lineTo(x + r * .94, y - z * up); g.lineTo(x + r + w + z * .06, y - z * up); g.lineWidth = Math.max(2, z * .06); g.strokeStyle = g.fillStyle; g.stroke(); } });
      } else if (tag === 'SUB' || tag === 'SUP') { const k = boxes(g, n, z * .68, { one: 1 }), dy = z * (tag === 'SUB' ? .2 : -.4); out.push({ w: sum(k) + z * .04, glue: 1, d: (x, y) => line(k, x, y + dy) }); }
      else if (c === 'op') { const m = z * .24, k = boxes(g, n, z, { one: 1 }); out.push({ w: sum(k) + m * 2, d: (x, y) => line(k, x + m, y) }); }
      else if (c === 'tx') { const k = boxes(g, n, z, { one: 1 }), m = z * .1; out.push({ w: sum(k) + m * 2, tall: k.some(q => q.tall), d: (x, y) => line(k, x + m, y) }); }   // 式子不拆行
      else out.push(...boxes(g, n, z, Object.assign({}, st, { it: tag === 'I' })));
    });
    return out;
  }
  const sum = b => b.reduce((t, x) => t + x.w, 0), line = (b, x, y) => b.forEach(k => { k.d(x, y); x += k.w; });
  /** 折行；標點不放行首，下標不和前一個字分開 */
  function wrap(b, w) {
    const L = [[]]; let x = 0;
    b.forEach(k => { const cur = L[L.length - 1]; if (x + k.w > w && cur.length && !k.glue && !/^[，。、；：！？）」』%]/.test(k.s || '')) { const nx = [k]; if (/^[（「『]$/.test(cur[cur.length - 1].s || '')) nx.unshift(cur.pop()); L.push(nx); x = sum(nx); } else { cur.push(k); x += k.w; } });
    return L;
  }
  const note = (g, t, z, w) => { const d = document.createElement('div'); d.innerHTML = WL.tex(t); return wrap(boxes(g, d, z, {}), w); };
  const txt = (g, s, x, y, z, wt, c, al) => { g.font = `${wt} ${z}px ${F}`; g.fillStyle = c; g.textAlign = al || 'left'; g.fillText(s, x, y); const w = g.measureText(s).width; g.textAlign = 'left'; return w; };
  const rr = (g, x, y, w, h, r, c) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); if (c) { g.fillStyle = c; g.fill(); } };
  const star = (g, x, y, r, on) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .47 : r; g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .3; g.strokeStyle = g.fillStyle = on ? YE : '#D9DDF0'; g.stroke(); g.fill(); };
  const page = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); return [c, g]; };
  const birds = {};
  const bird = m => birds[m] || (birds[m] = new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(WL.bird(m, 'width="960" height="960"')); }));

  // ---------- 第一張：證書 ----------
  function cover(R, who, im) {
    const [c, g] = page(), K = WL.COURSE, PW = 800;
    // 左邊：山中湖的清晨
    g.save(); g.beginPath(); g.rect(0, 0, PW, H); g.clip();
    let q = g.createLinearGradient(0, 0, 0, 1120); q.addColorStop(0, '#8F86F0'); q.addColorStop(.6, '#C9C2FA'); q.addColorStop(1, '#FFE3C2'); g.fillStyle = q; g.fillRect(0, 0, PW, H);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(610, 330, 92, 0, 7); g.fill();
    const poly = (p, col) => { g.beginPath(); p.forEach(v => g.lineTo(v[0], v[1])); g.closePath(); g.fillStyle = col; g.fill(); };
    poly([[-60, 1130], [140, 720], [260, 860], [420, 540], [600, 850], [700, 740], [900, 1130]], '#7C86D8');
    poly([[420, 540], [345, 690], [385, 668], [420, 712], [462, 660], [508, 692]], '#fff'); poly([[140, 720], [92, 818], [128, 800], [156, 826], [204, 795]], '#fff'); poly([[700, 740], [668, 779], [700, 796], [728, 850], [752, 840]], '#fff');
    poly([[-20, 1130], [-20, 1010], [120, 960], [300, 1060], [470, 1010], [640, 1070], [820, 980], [820, 1130]], '#5FA98A');
    q = g.createLinearGradient(0, 1120, 0, H); q.addColorStop(0, '#9ED3F7'); q.addColorStop(1, '#4E7FD9'); g.fillStyle = q; g.fillRect(0, 1120, PW, H - 1120);
    g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 9; g.lineCap = 'round';
    [[70, 1200, 3], [500, 1230, 3], [40, 1500, 4], [470, 1590, 4], [180, 1670, 3]].forEach(([x, y, n]) => { g.beginPath(); g.moveTo(x, y); for (let i = 0; i < n; i++) { g.quadraticCurveTo(x + i * 72 + 18, y - 24, x + i * 72 + 36, y); g.quadraticCurveTo(x + i * 72 + 54, y + 24, x + i * 72 + 72, y); } g.stroke(); });
    g.fillStyle = 'rgba(32,50,120,.18)'; g.beginPath(); g.ellipse(400, 1428, 270, 34, 0, 0, 7); g.fill(); g.fillStyle = '#F4E3BE'; g.beginPath(); g.ellipse(400, 1405, 262, 46, 0, 0, 7); g.fill();
    if (im) g.drawImage(im, 90, 800, 620, 620);
    g.restore();
    txt(g, K.name, 400, 150, 58, 800, '#fff', 'center'); txt(g, 'Gavin Physics', 400, 206, 36, 600, 'rgba(255,255,255,.92)', 'center');

    // 右邊：文字
    const X = PW + 110, RW = W - X - 110;
    txt(g, '水宮鳥學習認證書', X, 236, 116, 900, BR);
    const hi = '恭喜 '; let nz = 92, nm = who.name; while (tw(g, `800 ${nz}px ${F}`, nm) > RW - 460 && nz > 44) nz -= 4;
    let x = X + txt(g, hi, X, 408, 56, 700, INK); const nw = Math.max(320, tw(g, `800 ${nz}px ${F}`, nm) + 60); txt(g, nm, x + nw / 2, 404, nz, 800, INK, 'center'); g.fillStyle = YE; g.fillRect(x, 430, nw, 9); x += nw;
    txt(g, '同學', x + 24, 408, 56, 700, INK);
    const more = R.n2 ? `，以及 ${R.n2} 個普通版主題` : '';
    note(g, `自己動手做實驗、一步一步找出規律，學會了 ${R.n} 個主題${more}。`, 48, RW).forEach((l, i) => { g.fillStyle = INK; line(l, X, 526 + i * 68); });
    // 成績三格
    const box = [['學會的主題', R.n, ` / ${R.all}`], ['拿到的星星', R.stars, ` / ${R.all * 3}`], ['完成的挑戰', R.op, ` / ${R.all}`]], bw = (RW - 48) / 3, by = 640;
    box.forEach((b, i) => { const bx = X + i * (bw + 24); rr(g, bx, by, bw, 168, 30, PALE); txt(g, b[0], bx + 34, by + 56, 36, 700, MUT); const w = txt(g, String(b[1]), bx + 34, by + 138, 78, 900, BR); txt(g, b[2], bx + 40 + w, by + 138, 42, 700, MUT); });
    // 學了什麼：依章列出主題
    let y = 902; txt(g, '學會的內容', X, y, 46, 800, INK); y += 26;
    const lay = z => {
      const gap = 16, ph = z * 1.720, lab = R.G[0].no ? z * 4.300 : 0, rows = R.G.map(k => {
        const rw = [[]]; let u = 0; k.own.forEach(o => { const t = nameOf(o.L), w = tw(g, `700 ${z}px ${F}`, t) + z * 1.200; if (u + w > RW - lab && u) { rw.push([]); u = 0; } rw[rw.length - 1].push([t, w]); u += w + gap; }); return { no: k.no, rw };
      });
      return { rows, ph, gap, lab, h: rows.reduce((t, r) => t + r.rw.length * (ph + 12) + z * .4, 0) };
    };
    let z = 44, P = lay(z); while (P.h > 1520 - y && z > 22) P = lay(--z);
    P.rows.forEach(r => { if (r.no) txt(g, `第 ${r.no} 章`, X, y + 12 + P.ph * .68, z, 700, MUT); r.rw.forEach(l => { let u = X + P.lab; y += 12; l.forEach(([t, w]) => { rr(g, u, y, w, P.ph, P.ph / 2, '#fff'); g.strokeStyle = '#BDB6F6'; g.lineWidth = 3; g.stroke(); txt(g, t, u + w / 2, y + P.ph * .68, z, 700, BR, 'center'); u += w + P.gap; }); y += P.ph; }); y += z * .4; });
    // 日期、帳號、印章
    g.fillStyle = '#DEE2F4'; g.fillRect(X, 1548, RW, 3);
    txt(g, `發給日期　${who.date}`, X, 1616, 40, 700, INK); txt(g, `${who.cls ? `班級座號　${who.cls}　　` : ''}練習帳號　${who.nick}`, X, 1674, 34, 600, MUT);
    const sx = W - 214, sy = 1590; g.save(); g.translate(sx, sy); g.rotate(-.12); g.strokeStyle = RED; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.fillStyle = 'rgba(255,255,255,.94)'; g.fill(); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 98, 0, 7); g.stroke(); txt(g, '水宮鳥', 0, -4, 54, 900, RED, 'center'); txt(g, '認證', 0, 54, 46, 900, RED, 'center'); g.restore();
    return c;
  }

  // ---------- 後面幾張：每個主題學到的重點 ----------
  function detail(R, who) {
    const Z = 35, LH = 53, CW = 1090, top = 236, bot = 1640, out = []; let c, g, col = 2, y = 0;
    const X = () => 110 + col * (CW + 80);
    const next = () => { col++; if (col > 1) { [c, g] = page(); out.push([c, g]); col = 0; txt(g, '我學會的內容', 110, 150, 68, 900, BR); txt(g, `${who.name}　${who.date}`, W - 110, 146, 36, 600, MUT, 'right'); g.fillStyle = YE; g.fillRect(110, 176, W - 220, 7); } y = top; };
    next();
    R.G.forEach(k => {
      let head = !!k.no;
      k.own.forEach(o => {
        const T = WL.teach[o.L.id].steps, ns = (o.L.top || []).map(q => T[q - 1].note).filter(Boolean), fit = () => ns.map(t => note(g, t, Z, CW - 44)), lh = l => l.some(b => b.tall) ? LH * 1.340 : LH, h = 72 + fit().flat().reduce((t, l) => t + lh(l), 0) + 26;
        if (y + h + (head ? 84 : 0) > bot && y > top) next();
        if (head) { rr(g, X(), y, CW, 64, 18, PALE); txt(g, `第 ${k.no} 章　${k.t}`, X() + 24, y + 45, 38, 800, BR); y += 90; head = false; }
        const w = txt(g, nameOf(o.L), X(), y + 42, 42, 800, INK); o.s.forEach((on, i) => star(g, X() + w + 44 + i * 46, y + 28, 15, on)); y += 72;
        fit().forEach(ll => ll.forEach((l, i) => { const e = lh(l); y += e; if (!i) { g.fillStyle = OR; g.beginPath(); g.arc(X() + 14, y - 25 - (e - LH) * .3, 7, 0, 7); g.fill(); } g.fillStyle = INK; line(l, X() + 40, y - 13 - (e - LH) * .34); })); y += 26;
      });
    });
    out.forEach(([, k], i) => { txt(k, '三顆星：學完每一步、完成實驗台挑戰、答對題庫題。' + (R.n2 ? '普通版目前只有學習一顆星。' : ''), 110, 1700, 30, 500, MUT); txt(k, `${i + 1} / ${out.length}`, W - 110, 1700, 30, 600, MUT, 'right'); });
    return out.map(p => p[0]);
  }

  // ---------- 輸出 ----------
  const blobOf = (c, type, k) => new Promise(ok => c.toBlob(ok, type, k));
  /** 每頁一張 JPEG 的最小 PDF（A4 橫式） */
  async function pdf(pages) {
    const enc = new TextEncoder(), part = [], at = []; let n = 0; const put = v => { const b = typeof v === 'string' ? enc.encode(v) : v; part.push(b); n += b.length; }, obj = (i, s) => { at[i] = n; put(`${i} 0 obj\n${s}`); };
    put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>\nendobj\n'); obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>\nendobj\n`);
    for (let i = 0; i < pages.length; i++) {
      const a = 3 + i * 3, im = new Uint8Array(await (await blobOf(pages[i], 'image/jpeg', .92)).arrayBuffer()), s = 'q 842 0 0 595 0 0 cm /I Do Q';
      obj(a, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 842 595]/Resources<</XObject<</I ${a + 1} 0 R>>>>/Contents ${a + 2} 0 R>>\nendobj\n`);
      obj(a + 1, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${im.length}>>\nstream\n`); put(im); put('\nendstream\nendobj\n');
      obj(a + 2, `<</Length ${s.length}>>\nstream\n${s}\nendstream\nendobj\n`);
    }
    const x = n, N = 3 + pages.length * 3; put(`xref\n0 ${N}\n0000000000 65535 f \n`); for (let i = 1; i < N; i++) put(String(at[i]).padStart(10, '0') + ' 00000 n \n'); put(`trailer\n<</Size ${N}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return new Blob(part, { type: 'application/pdf' });
  }
  const save = (b, name) => { const a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); };

  WL.viewCert = root => {
    const u = window.PhyAPI && PhyAPI.user(), R = learned(), any = R.n + R.n2, head = `<header class="lv-head"><div><h1 tabindex="-1">學習認證書${WL.spark}</h1><p>把學會的主題印成一張證書，可以交作業，也可以放進學習歷程。</p></div></header>`;
    const say = (m, t, b) => { root.innerHTML = `<div class="wrap certp">${head}<div class="certno"><span>${WL.bird(m)}</span><div><p>${t}</p>${b}</div></div></div>`; };
    if (!u) { say('think', '先登入練習帳號，水宮鳥才知道證書要發給誰。登入後，學習紀錄也會跟著你的帳號分開存。', `<a class="btn big" href="${WL.ORIGIN}practice/?back=${encodeURIComponent(location.pathname + '#cert')}">${icon('user')}登入或註冊</a>`); return; }
    if (!any) { say('happy', '學完任何一個主題的「一步步學」，就可以領證書了。', `<a class="btn big" href="#home">去學第一個${icon('next')}</a>`); return; }
    root.innerHTML = `<div class="wrap certp">${head}<form class="certf"><label>證書上的姓名<input id="ce-n" maxlength="16" autocomplete="off" value="${esc(u.nick)}"></label><label>班級座號（可以不填）<input id="ce-c" maxlength="14" autocomplete="off" value="${esc(u.classCode || '')}"></label><div class="certb"><button type="button" class="btn" data-pdf disabled>${icon('down')}下載 PDF</button><button type="button" class="btn soft" data-png disabled>${icon('down')}下載圖片</button></div><p class="hdn">姓名和班級只印在證書上，不會儲存，也不會上傳。</p></form><div class="certv" aria-live="polite"></div></div>`;
    const n = $('#ce-n', root), k = $('#ce-c', root), v = $('.certv', root), b1 = $('[data-pdf]', root), b2 = $('[data-png]', root); let P = [], run = 0, tm, urls = [], gone = false;
    const d = new Date(), date = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`, file = () => `水宮鳥學習認證書_${(n.value.trim() || u.nick).replace(/[\\/:*?"<>|\s]/g, '')}`;
    const draw = async () => {
      const me = ++run, who = { name: n.value.trim() || u.nick, cls: k.value.trim(), nick: u.nick, date };
      try { await Promise.all([400, 700, 900].map(w => document.fonts.load(`${w} 40px "WL Sans"`, '水宮鳥'))); } catch (e) { /* 用系統字型 */ }
      const im = await bird('joy'); if (gone || me !== run) return;
      const pg = [cover(R, who, im)].concat(detail(R, who)), bl = await Promise.all(pg.map(c => blobOf(c, 'image/png'))); if (gone || me !== run) return;
      urls.forEach(URL.revokeObjectURL); urls = bl.map(b => URL.createObjectURL(b)); P = pg.map((c, i) => [c, bl[i]]);
      v.innerHTML = urls.map((s, i) => `<img data-cm src="${s}" width="${W}" height="${H}" alt="${i ? '學會的內容，第 ' + i + ' 頁' : esc(`水宮鳥學習認證書：${who.name}，學會 ${R.n} 個主題`)}">`).join(''); b1.disabled = b2.disabled = false;
    };
    n.oninput = k.oninput = () => { clearTimeout(tm); tm = setTimeout(draw, 350); }; $('form', root).onsubmit = e => e.preventDefault();
    b1.onclick = async () => { clearTimeout(tm); await draw(); b1.disabled = true; save(await pdf(P.map(p => p[0])), file() + '.pdf'); b1.disabled = false; WL.toast('已下載。沒看到檔案的話，長按下面的圖片也可以存'); };
    b2.onclick = async () => { clearTimeout(tm); await draw(); save(P[0][1], file() + '.png'); WL.toast('已下載。沒看到檔案的話，長按下面的圖片也可以存'); };
    draw(); return () => { gone = true; clearTimeout(tm); urls.forEach(URL.revokeObjectURL); };
  };
})();
