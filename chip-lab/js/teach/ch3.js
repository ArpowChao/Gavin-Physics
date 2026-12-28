/* 第 3 章：電晶體、NAND、七種閘、3D 麵包板。欄位說明見 ch1.js。 */
(function () {
  const tt4 = id => ({ id, cols: ['A', 'B', '燈'], rows: [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => ({ name: `A 是 ${a}，B 是 ${b}`, test: l => +!!l.p.a === a && +!!l.p.b === b, vals: l => [a + '', b + '', (l.lit ? l.lit() : l.out()) + ''] })) });
  Object.assign(WL.teach, {
    npn: { steps: [
      { sec: '一顆電晶體', t: '按下開關 A', say: '圓圈就是電晶體。燈接在它上面，現在電過不去。', set: { mode: 'one', a: 0 }, see: [], ctl: [], do: { text: '點開關 A，把它變成 1。', test: l => l.p.a, tip: '點圖上左邊寫著 A 的方塊。' }, got: '燈亮了！可是開關 A 並沒有直接接到燈。' },
      { key: 'pin', t: '三隻腳', say: '電晶體有三隻腳，叫 B、C、E。跟著亮起來的線看。', set: { mode: 'one', a: 1 }, see: ['pin'], ctl: ['a'], ask: { q: '開關 A 的電送到哪一隻腳？', opts: [['B'], ['C', 'C 接在燈的下面。'], ['E', 'E 接到最下面的地線。']], ans: 0 }, got: 'B 有電，C 到 E 就通了，電才流過燈。', cmp: true, note: '電晶體是用電控制的開關：B 有電，C 到 E 就通。' },
      { t: '黃色的小零件', say: '開關 A 和 B 腳之間，有一個電阻。', keep: true, set: { a: 1 }, see: ['pin'], ctl: ['a'], ask: { q: '為什麼要放電阻？', opts: [['讓電流更大', '電阻會讓電流變小。'], ['不讓太多電流進 B 腳，免得燒壞'], ['裝飾用', '沒有它，電晶體很容易壞。']], ans: 1 }, got: '控制只需要一點點電，太多反而會燒壞。' },
      { sec: '兩顆電晶體', key: 'ser', t: '前後排隊', say: '兩顆接成一條路，電要連續通過兩顆。', set: { mode: 'ser', a: 0, b: 0 }, see: [], ctl: ['a', 'b'], rec: tt4('ser'), got: '兩顆都打開燈才亮，這就是 AND。', note: '前後排隊 = AND。' },
      { key: 'par', t: '左右並排', say: '這次分成兩條路。', set: { mode: 'par', a: 0, b: 0 }, see: [], ctl: ['a', 'b'], rec: tt4('par'), got: '走哪一條路都可以，這就是 OR。', note: '左右並排 = OR。' },
      { sec: '唱反調', t: '接在燈旁邊', say: '這次燈不在電晶體的上面，是在旁邊。現在燈是亮的。', set: { mode: 'inv', a: 0 }, see: [], ctl: [], do: { text: '按開關 A，看燈怎麼變。', test: l => l.p.a, tip: '點圖上左邊的 A。' }, got: '按下去反而暗了！' },
      { key: 'inv', t: '電去哪裡了？', say: '看看亮起來的線走哪一邊。', keep: true, set: { a: 1 }, see: [], ctl: ['a'], ask: { q: '這種接法是哪一種閘？', opts: [['AND', 'AND 要兩個輸入。'], ['OR', 'OR 要兩個輸入。'], ['NOT']], ans: 2 }, got: '電晶體打開，電就從它那邊流走，不經過燈。', note: '接在燈旁邊 = NOT。' },
    ], ex: { title: '看電路猜功能', given: '一個電路有兩顆電晶體前後排隊，燈接在上面。開關 A 按下，開關 B 沒按。', set: { mode: 'ser', a: 1, b: 0 }, see: [], after: [], lines: [
      { q: '第一顆電晶體（A）是？', opts: [['打開'], ['關著', 'A 按下了，B 腳有電。']], ans: 0, add: 'A = 1 → 第一顆打開' },
      { q: '第二顆電晶體（B）是？', opts: [['打開', 'B 沒按，沒有電送過去。'], ['關著']], ans: 1, add: 'B = 0 → 第二顆關著' },
      { q: '燈會？', opts: [['亮', '路上還有一顆關著。'], ['暗']], ans: 1, add: '路斷了 → 燈暗' }], result: '1 AND 0 = 0。看懂排法，就知道是哪一種閘。' } },

    nand: { steps: [
      { sec: '認識 NAND', t: '前面有小圓圈', say: 'NAND 是 AND 後面再接一個 NOT，小圓圈就代表 NOT。', set: { make: 'one', a: 0, b: 0 }, see: ['out'], ctl: ['a', 'b'], rec: tt4('nand'), got: '只有兩個都是 1，燈才會暗。' },
      { key: 'rule', t: '和 AND 比一比', say: 'AND 的燈依序是 0、0、0、1。', tab: 'nand', set: { make: 'one', a: 1, b: 1 }, see: ['tt'], ctl: [], ask: { q: 'NAND 和 AND 有什麼關係？', opts: [['完全相反'], ['一模一樣', '兩個都是 1 時，AND 是 1，NAND 是？'], ['沒有關係', '把兩張表排在一起看。']], ans: 0 }, got: '每一格都相反。', note: 'NAND 是 AND 的相反：兩個都是 1 才得 0。' },
      { t: '只要兩顆電晶體', say: '切到電晶體看看。', set: { make: 'one', a: 0, b: 0 }, see: ['tt', 'tr'], ctl: [], do: { text: '切到「電晶體」，再把 A、B 都變成 1。', test: l => l.p.view === 'tr' && l.p.a && l.p.b, tip: '先按左上角「電晶體」，再點 A 和 B。' }, got: '兩顆都打開，電就從這條路流走，燈才會暗。', note: '一顆 NAND 裡面有 2 顆電晶體。' },
      { sec: '開始蓋', key: 'not', t: '蓋出 NOT', say: '把兩隻腳接到同一個開關 A。', set: { make: 'not', a: 0 }, see: ['tt', 'cnt'], ctl: ['a'], ask: { q: '看右邊的表，它變成哪一種閘？', opts: [['一條線', '進去 0，出來的是 1。'], ['NOT']], ans: 1 }, got: '兩隻腳永遠一樣，就只會出現 0、0 或 1、1。', note: '兩隻腳接在一起，NAND 就變成 NOT。' },
      { t: '蓋出 AND', say: 'NAND 是「AND 再反過來」。那就再反一次！', set: { make: 'and', a: 1, b: 1 }, see: ['tt', 'cnt'], ctl: ['a', 'b'], ask: { q: '第二顆 NAND 在做什麼？', opts: [['當 NOT，把結果反回來'], ['當 AND', '看它的兩隻腳，是接在同一條線上。']], ans: 0 }, got: '反兩次，就變回 AND。', note: '2 顆 NAND 可以做出 AND。' },
      { t: '蓋出 OR', say: '這次先把 A 和 B 都反過來，再一起送進 NAND。', set: { make: 'or', a: 0, b: 0 }, see: ['tt', 'cnt'], ctl: ['a', 'b'], ask: { q: '一共用了幾顆 NAND？', opts: [['2 顆', '前面兩顆，後面還有一顆。'], ['3 顆'], ['4 顆', '再數一次圖上的積木。']], ans: 1 }, got: '3 顆就做出 OR 了。', cmp: true, note: '3 顆 NAND 可以做出 OR。' },
      { t: '為什麼要這麼做？', say: '工廠只要會大量生產一種零件，就能蓋出全部。', set: { make: 'or', a: 1, b: 0 }, see: ['tt', 'cnt'], ctl: [], ask: { q: '只生產一種零件，最大的好處是？', opts: [['比較容易做得又多又好'], ['晶片會變透明', '零件的種類不會改變顏色。'], ['就不需要電了', '還是需要電。']], ans: 0 }, got: '隨身碟裡的「NAND Flash」，名字也是從這種閘來的。' },
    ], ex: { title: '數電晶體', given: '一顆 XOR 可以用 4 顆 NAND 組成。請問裡面一共有幾顆電晶體？', set: { make: 'one', a: 0, b: 0, view: 'tr' }, see: ['tt'], after: ['tt', 'trn'], lines: [
      { q: '一顆 NAND 有幾顆電晶體？', opts: [['1 顆', '看圖，A 和 B 各控制一顆。'], ['2 顆']], ans: 1, add: '1 顆 NAND = 2 顆電晶體' },
      { q: '4 顆 NAND 呢？', opts: [['6 顆', '4 + 2 不對，每一顆 NAND 都有 2 顆。'], ['8 顆']], ans: 1, add: '4 × 2 = 8' }], result: '一共 8 顆，跟樓梯那一關看到的一樣。' } },

    gates: { steps: [
      { sec: '已經認識的', t: 'AND 和 OR', say: '每試一種輸入，右邊的表就會記下來。', set: { k: 'AND', a: 0, b: 0 }, see: ['tt'], ctl: ['k'], do: { text: '把 AND 的四種輸入都試過。', test: l => l.p.k === 'AND' && l.seen() === 4, tip: '點 A 和 B，讓表格的問號全部消失。' }, got: 'AND 只亮一次：兩個都是 1。' },
      { t: '加一個小圓圈', say: '這是 NAND，AND 的前端多一個小圓圈。', set: { k: 'NAND', a: 0, b: 0 }, see: ['tt'], ctl: [], do: { text: '把 NAND 的四種輸入都試過。', test: l => l.seen() === 4, tip: '點 A 和 B，讓表格的問號全部消失。' }, got: '亮三次，暗一次，跟 AND 完全相反。' },
      { key: 'dot', t: '小圓圈的意思', say: '回想一下 NOT 的符號，前端也有小圓圈。', keep: true, set: { k: 'NAND' }, see: ['tt'], ctl: ['k'], ask: { q: '小圓圈代表？', opts: [['把結果反過來'], ['多一個輸入', '輸入在左邊，小圓圈在右邊的輸出。']], ans: 0 }, got: '看到小圓圈，就把結果反過來。', note: '符號前端的小圓圈，代表把結果反過來。' },
      { sec: '新朋友', key: 'nor', t: 'NOR', say: 'OR 加上小圓圈，就是 NOR。', set: { k: 'NOR', a: 0, b: 0 }, see: ['tt'], ctl: [], do: { text: '把 NOR 的四種輸入都試過。', test: l => l.seen() === 4, tip: '點 A 和 B。' }, got: '只有兩個都是 0 才亮。阿波羅登月的導航電腦，就是用 NOR 閘蓋出來的。', note: 'NOR 是 OR 的相反：只要有一個 1 就得 0。' },
      { key: 'xnor', t: 'XNOR', say: 'XOR 加上小圓圈，就是 XNOR。', set: { k: 'XNOR', a: 0, b: 0 }, see: ['tt'], ctl: [], do: { text: '把 XNOR 的四種輸入都試過。', test: l => l.seen() === 4, tip: '點 A 和 B。' }, got: '兩個一樣就亮，可以拿來比對資料是不是相同。', note: 'XNOR 是 XOR 的相反：兩個一樣才得 1。' },
      { t: '要試幾次？', say: '如果不知道是哪一種閘，只試一次夠嗎？', set: { k: 'OR', a: 1, b: 1 }, see: ['tt'], ctl: ['k'], ask: { q: 'A、B 都是 1，燈亮了。它可能是誰？', opts: [['一定是 AND', 'OR 和 XNOR 在 1、1 時也會亮。'], ['AND、OR、XNOR 都有可能']], ans: 1 }, got: '所以四種輸入都要試，才能確定。', cmp: true, note: '兩個輸入有 4 種組合，全部試過才認得出是哪一種閘。' },
    ], ex: { title: '從表格找出身分', given: '一顆神祕晶片：輸入 00 得 1，01 得 1，10 得 1，11 得 0。它是誰？', set: { k: 'NAND', a: 0, b: 0, hide: true }, see: [], after: ['tt'], lines: [
      { q: '燈亮了幾次？', opts: [['3 次'], ['1 次', '數數看有幾個結果是 1。']], ans: 0, add: '亮 3 次 → OR 或 NAND' },
      { q: '輸入 00 時，OR 會得到？', opts: [['1', 'OR 至少要有一個 1。'], ['0']], ans: 1, add: '00 得 1 → 不是 OR' },
      { q: '所以它是？', opts: [['NAND'], ['NOR', 'NOR 只會亮一次。']], ans: 0, add: '它是 NAND' }], result: '先數亮幾次，再看最特別的那一列。' } },

    board: { steps: [
      { sec: '看懂真的零件', key: 'led', t: '點亮 LED', say: '這是一塊麵包板。電從紅線進來，經過電阻、LED、按鈕，再回到黑線。', set: { ex: 'LED', bug: '' }, see: ['st'], ctl: ['pa'], do: { text: '按下按鈕，讓 LED 亮起來。', test: l => l.st.ex === 'LED' && l.lit(), tip: '點板子上的按鈕，或按右邊的「按開關 A」。' }, got: '亮了！電阻讓電流不會太大，保護 LED。', note: 'LED 要接電阻，而且有方向，插反就不會亮。' },
      { t: 'NOT 的實物', say: '黑色半圓形的零件就是電晶體。這是 NOT，還沒按就是亮的。', set: { ex: 'NOT', bug: '' }, see: ['st'], ctl: ['pa'], do: { text: '按下開關 A，讓燈熄掉。', test: l => l.st.ex === 'NOT' && l.sw(0) && !l.lit(), tip: '點板子上的按鈕，或按右邊的「按開關 A」。' }, got: '跟畫的一樣：電晶體打開，把電帶走了。' },
      { t: 'AND 的實物', say: '兩顆電晶體前後排隊。拖曳空白處，可以繞著板子看。', set: { ex: 'AND', bug: '' }, see: ['st'], ctl: ['pa', 'pb'], do: { text: '讓 LED 亮起來。', test: l => l.st.ex === 'AND' && l.lit(), tip: '兩個開關都要按下。' }, got: '兩個都按才亮。畫的電路，真的可以動！' },
      { sec: '抓錯誤', t: '燈怎麼都不亮', say: '有一顆零件插反了。LED 只讓電往一個方向走。', set: { ex: '', bug: 'LED' }, see: ['st'], ctl: ['pa', 'pb', 'chk'], do: { text: '點 LED，按「轉半圈」，再按「檢查修好了沒」。', test: l => !!l.solved.DBG3_LED, tip: '點一下 LED，板子左下角會出現「轉半圈」的按鈕。' }, got: '方向對了，電就過得去。', cmp: true },
      { key: 'float', t: '開關沒作用', say: '這是 NOT，可是怎麼按，燈都不會熄。開關左邊少了一條線。', set: { ex: '', bug: 'FLOAT' }, see: ['st'], ctl: ['pa', 'chk'], do: { text: '從紅色的 + 電源排，拉一條線到開關左邊那一排，再檢查。', test: l => !!l.solved.DBG3_FLOAT, tip: '點最下面、紅線旁的一個孔，再點開關左腳那一直排的空孔。' }, got: '開關有電可以送，就恢復正常了。', note: '電路不動時，先找電源，再看方向，最後看接線。' },
    ], ex: { title: '先想再動手', given: '你要在麵包板上做一個 OR，手上有兩顆電晶體、兩個按鈕、一顆 LED 和幾顆電阻。', set: { ex: 'OR', bug: '' }, see: ['st'], after: ['st'], lines: [
      { q: '兩顆電晶體要怎麼排？', opts: [['前後排隊', '前後排隊是 AND。'], ['左右並排']], ans: 1, add: 'OR → 左右並排' },
      { q: '兩顆的 C 腳要？', opts: [['接在一起，再接到 LED'], ['分開，只接一顆', '那另一顆打開也沒有用。']], ans: 0, add: 'C 腳接在一起 → 接 LED' },
      { q: '兩顆的 E 腳要？', opts: [['都接到 − 電源排'], ['接到 + 電源排', '電要從 + 流到 −，E 是出口。']], ans: 0, add: 'E 腳都接到 −' }], result: '板子上就是接好的 OR，按任何一個開關都會亮。' } },
  });
})();
