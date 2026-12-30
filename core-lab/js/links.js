/*
 * links.js：山中湖地圖的地點，以及概念之間的連線。
 * spots：關卡 id → [x, y, 概念名稱, 圖示]（世界座標 1600 × 800）
 * links：[先會的關卡, 教這件事的步驟, 接著學的關卡, 為什麼需要它]
 *   連線是依各關教學內容整理的，不是課本原文；步驟編號指向那一關的「一步步學」。改了教學步驟的順序，這裡要一起改。
 */
(function () {
  const G = {
    scale: '<path d="M6 32L32 6l10 10-26 26z"/><path d="M13 25l4 4M19 19l6 6M25 13l4 4"/>',
    atom: '<ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(35 24 24)"/><ellipse cx="24" cy="24" rx="19" ry="8" transform="rotate(-35 24 24)"/><circle cx="24" cy="24" r="4" class="f"/>',
    forces: '<path d="M24 4v12M24 44V32M4 24h12M44 24H32M19 11l5 5 5-5M19 37l5-5 5 5M11 19l5 5-5 5M37 19l-5 5 5 5"/>',
    coulomb: '<circle cx="13" cy="24" r="9.500"/><circle cx="35" cy="24" r="9.500"/><path d="M9 24h8M13 20v8M31 24h8"/>',
    decay: '<path d="M11 5h26M11 43h26M14 5q0 14 10 19Q14 29 14 43M34 5q0 14-10 19 10 5 10 19"/><path d="M19 40q5-7 10 0z" class="f"/>',
    graph: '<path d="M7 5v36h36"/><path d="M12 35L24 21l7 5L42 9"/>',
    force: '<rect x="5" y="16" width="24" height="17" rx="3"/><circle cx="12" cy="38" r="4"/><circle cx="24" cy="38" r="4"/><path d="M33 24h12M39 18l6 6-6 6"/>',
    spring: '<path d="M10 5h28M24 5v5l9 4-18 6 18 6-18 6 9 4v3"/><rect x="17" y="37" width="14" height="8" rx="2" class="f"/>',
    orbit: '<ellipse cx="24" cy="24" rx="20" ry="13"/><circle cx="31" cy="24" r="5.500" class="f"/><circle cx="8" cy="17" r="4" class="w"/>',
    induct: '<path d="M10 8v16a14 14 0 0 0 28 0V8h-9v16a5 5 0 0 1-10 0V8zM10 15h9M29 15h9"/>',
    home: '<path d="M17 34h14M19 41h10M24 6a13 13 0 0 0-8 23c1 1 2 2.500 2 5h12c0-2.500 1-4 2-5a13 13 0 0 0-8-23z"/>',
    em: '<path d="M24 22v22M16 44h16"/><circle cx="24" cy="18" r="4" class="f"/><path d="M14 28a14 14 0 0 1 0-20M34 28a14 14 0 0 0 0-20M8 33a22 22 0 0 1 0-30M40 33a22 22 0 0 0 0-30"/>',
    wave: '<path d="M3 24q5-19 10.500 0t10.500 0 10.500 0 10.500 0"/>',
    refract: '<path d="M4 25h40"/><path d="M9 5l15 20 7 19"/><path d="M24 8v34" stroke-dasharray="2 5"/>',
    fringe: '<path d="M8 8v32M16 5v38M24 3v42M32 5v38M40 8v32"/>',
    doppler: '<circle cx="24" cy="24" r="20"/><circle cx="28" cy="24" r="13"/><circle cx="32" cy="24" r="6"/><circle cx="34" cy="24" r="1.500" class="f"/>',
    energy: '<path d="M4 8Q24 66 44 8"/><circle cx="9" cy="12" r="4.500" class="f"/>',
    heat: '<path d="M19 28V9a5 5 0 0 1 10 0v19a9 9 0 1 1-10 0z"/><circle cx="24" cy="35" r="4" class="f"/><path d="M24 31V17"/>',
    eff: '<path d="M4 13h28M4 23h14q6 0 6 7v14M4 13v10M32 8l11 10-11 10v-5H18"/>',
    nuke: '<circle cx="15" cy="24" r="8"/><circle cx="35" cy="24" r="6"/><path d="M25 9l-2 5M25 39l-2-5M31 7l-3 6M31 41l-3-6"/>',
    black: '<circle cx="24" cy="24" r="9" class="f"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M10 38l4-4M34 14l4-4"/>',
    photo: '<path d="M4 41h40"/><path d="M6 8l5 3-2 5 5 3-2 5 5 3"/><path d="M24 36l9-15M27 22l6-1 1 6"/><circle cx="37" cy="12" r="5" class="f"/>',
    matter: '<path d="M4 38q5-26 10-13t10-18 10 18 10 13"/><circle cx="24" cy="38" r="3.500" class="f"/>',
    spectrum: '<rect x="4" y="12" width="40" height="24" rx="4"/><path d="M12 12v24M19 12v24M31 12v24M36 12v24"/>',
  };
  WL.LAKE = {
    w: 1600, h: 800,
    places: [
      { n: '起點碼頭', x: 92, y: 505, at: [150, 610] }, { n: '礦石洞', x: 262, y: 92, at: [250, 300] }, { n: '山坡草原', x: 424, y: 584, at: [610, 690] },
      { n: '湖心', x: 790, y: 556, at: [810, 400] }, { n: '溫泉谷', x: 1486, y: 470, at: [1310, 480] }, { n: '觀星峰', x: 1284, y: 168, at: [860, 120] },
    ],
    vault: [1480, 178],
    spots: {
      scale: [150, 610, '單位與數量級'],
      atom: [385, 168, '原子的結構'], forces: [168, 200, '四種基本力'], decay: [168, 366, '放射性'], coulomb: [372, 348, '靜電力'],
      graph: [340, 662, '運動與圖表'], force: [530, 650, '牛頓運動定律'], orbit: [715, 664, '天體運動'], spring: [900, 650, '彈力與摩擦力'],
      fringe: [700, 262, '光的干涉'], em: [990, 268, '電磁波'], refract: [845, 330, '反射與折射'], doppler: [585, 368, '都卜勒效應'], wave: [748, 442, '波的性質'], induct: [1075, 396, '電磁感應'], home: [960, 512, '家庭用電'],
      energy: [1115, 628, '能量守恆'], heat: [1276, 312, '熱與溫度'], eff: [1282, 500, '能量轉換與效率'], nuke: [1420, 632, '質能與核能'],
      spectrum: [596, 122, '原子光譜'], matter: [748, 140, '物質波'], photo: [960, 140, '光電效應'], black: [1112, 122, '黑體輻射'],
    },
    glyph: G,
    links: [
      ['scale', 8, 'graph', '公尺和秒：速度的單位就是用它們組成的'],
      ['scale', 15, 'force', '牛頓、焦耳這些單位怎麼拆開'],
      ['scale', 2, 'atom', '原子和原子核有多小，用 10 的次方比'],
      ['scale', 13, 'em', '波長常用奈米 nm，要會換算成公尺'],
      ['atom', 7, 'forces', '正電全擠在很小的原子核裡'],
      ['atom', 9, 'decay', '原子核由質子和中子組成'],
      ['atom', 3, 'coulomb', '電子帶負電，原子裡有正電也有負電'],
      ['atom', 7, 'spectrum', '原子中心是原子核，電子在外面'],
      ['forces', 5, 'decay', '弱力會讓中子變身，這就是 β 衰變'],
      ['forces', 2, 'nuke', '強力把質子和中子黏在一起'],
      ['forces', 6, 'spring', '摩擦力、正向力的本質是電磁力'],
      ['decay', 7, 'nuke', '原子核可以變成另一種原子核'],
      ['coulomb', 10, 'orbit', '和距離平方成反比，萬有引力也一樣'],
      ['coulomb', 1, 'em', '先認識電荷，再看它振動時發生什麼事'],
      ['graph', 6, 'force', '加速度：每秒速度變化多少'],
      ['graph', 3, 'energy', '速度怎麼算，動能和它有關'],
      ['force', 10, 'spring', '合力為零時，力剛好互相抵銷'],
      ['force', 1, 'orbit', '慣性：沒有受力就會直線飛走'],
      ['force', 3, 'energy', '力會讓物體加速，也把能量交給它'],
      ['spring', 8, 'energy', '摩擦力會讓力學能變少'],
      ['wave', 5, 'em', '波速、頻率、波長的關係 v = fλ'],
      ['wave', 8, 'refract', '進入不同介質，頻率不變、波速改變'],
      ['wave', 3, 'fringe', '波長、波峰和波谷'],
      ['wave', 7, 'doppler', '波速由介質決定，和波源無關'],
      ['em', 4, 'refract', '光是一種電磁波'],
      ['refract', 8, 'fringe', '光是粒子還是波，靠干涉來判斷'],
      ['induct', 9, 'em', '磁場改變會產生電'],
      ['induct', 13, 'home', '家裡的電，就是用電磁感應發出來的'],
      ['em', 5, 'black', '紅外線、可見光、紫外線怎麼排'],
      ['em', 6, 'photo', '頻率越高，波長越短'],
      ['home', 4, 'eff', '功率大的電器，用電比較多'],
      ['energy', 6, 'heat', '動能：分子跑得越快，動能越大'],
      ['energy', 11, 'eff', '總能量永遠守恆，只是換了形式'],
      ['energy', 11, 'photo', '能量守恆：給的 ＝ 用掉的 ＋ 剩下的'],
      ['heat', 5, 'eff', '熱會從高溫流向低溫'],
      ['heat', 8, 'black', '絕對溫度 K'],
      ['black', 6, 'photo', '能量一份一份給，每份 E = hf'],
      ['photo', 6, 'spectrum', '光子的能量 E = hf'],
      ['photo', 5, 'matter', '光是一顆一顆的光子'],
      ['fringe', 7, 'matter', '亮紋和暗紋是怎麼來的'],
    ],
  };
  /** 普通版的 id 是「簡單版 id + 2」，地點、圖示、連線都共用 */
  WL.baseId = id => WL.LAKE.spots[id] ? id : String(id).replace(/\d$/, '');
  WL.glyph = id => WL.LAKE.glyph[WL.baseId(id)];
  /** 這一關要先會什麼、學完可以去哪裡。普通版要先會的，是同一個地點的簡單版 */
  WL.before = id => WL.baseId(id) !== id ? [{ id: WL.baseId(id), step: 1, why: '簡單版的基本觀念' }].concat(WL.before(WL.baseId(id))) : WL.LAKE.links.filter(l => l[2] === id).map(l => ({ id: l[0], step: l[1], why: l[3] }));
  WL.next = id => WL.LAKE.links.filter(l => l[0] === WL.baseId(id)).map(l => ({ id: WL.baseId(id) !== id && WL.find(l[2] + '2') ? l[2] + '2' : l[2], step: l[1], why: l[3] }));
  WL.spotName = id => WL.LAKE.spots[WL.baseId(id)][2] + (WL.baseId(id) !== id ? '（普通）' : '');
})();

/*
 * 跟不上時走回去學：記住從哪一關的哪一步離開，學完可以直接走回來。只存在這個分頁（sessionStorage）。
 * 自己跑去別的關卡時就清掉，不會一直跟著。
 */
(function () {
  const KEY = 'gp_core_back', read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || []; } catch (e) { return []; } }, write = v => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  WL.backTo = () => read().pop() || null;
  WL.detour = (id, at, to, step) => { const s = read(); s.push({ id, at, to }); write(s.slice(-6)); location.hash = `level-${to}-${step}`; };
  WL.arrive = id => { let s = read(); while (s.length && s[s.length - 1].id === id) s.pop(); if (s.length && s[s.length - 1].to !== id) s = []; write(s); };
  /** 每一步的老師列都有的兩個按鈕 */
  WL.helpRow = (id, at) => { const b = WL.backTo(), pre = WL.before(id).length; return (pre ? '<button type="button" data-help>跟不上？</button>' : '') + (b ? `<button type="button" class="bk" data-back>${WL.icon('back')}走回${WL.esc(WL.spotName(b.id))}</button>` : ''); };
  WL.helpBind = (box, id, at) => {
    const h = box.querySelector('[data-help]'), k = box.querySelector('[data-back]'), b = WL.backTo(); if (k) k.onclick = () => { location.hash = `level-${b.id}-${b.at}`; };
    if (h) h.onclick = () => {
      // 一次只推薦一個：先推還沒學過的，不是這個再換下一個
      const P = WL.before(id).slice().sort((a, c) => WL.stars(WL.find(a.id))[0] - WL.stars(WL.find(c.id))[0]); let n = 0;
      const d = document.createElement('dialog'); d.className = 'helpd'; d.setAttribute('aria-labelledby', 'hd-t');
      const paint = () => {
        const q = P[n]; d.innerHTML = `<div class="g-head"><h2 id="hd-t">跟不上沒關係</h2><button type="button" class="ib" data-x aria-label="關閉">${WL.icon('x')}</button></div>
          <div class="say">${WL.bird('think')}<p>是不是這裡還不熟？<br><b>${WL.esc(q.why)}</b></p></div><button type="button" class="btn big wide" data-go>走回${WL.esc(WL.spotName(q.id))}${WL.baseId(id) === q.id ? '（簡單版）' : ''}看一下${WL.icon('next')}</button><p class="hdn">學完按「走回」，就會回到這裡的第 ${at} 步。</p>${P.length > 1 ? '<button type="button" class="link" data-nx>不是這個，換一個</button>' : ''}`;
        d.querySelector('[data-go]').onclick = () => { d.close(); WL.detour(id, at, q.id, q.step); }; const x = d.querySelector('[data-nx]'); if (x) x.onclick = () => { n = (n + 1) % P.length; paint(); };
      };
      document.body.appendChild(d); d.onclose = () => d.remove(); d.onclick = e => { if (e.target === d || e.target.closest('[data-x]')) d.close(); }; paint(); d.showModal();
    };
  };
})();
