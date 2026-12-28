/*
 * lessons.js：六關的外框。逐步教學的內容在 teach.js。
 *   predict  ① 先猜：情境問題，沒有對錯，教到那一步時拿出來比較
 *   tries    自由實驗的建議玩法
 *   op       ④ 挑戰：在實驗台上達成指定條件
 *   bank     ④ 題庫題的題幹開頭（內容取自 wave-optics/data/questionBank.js）；back 是答錯時要回去複習的步驟（teach.js 的 key）
 *   vault    密碼任務的線索
 */
WL.lessons = [
  {
    id: 'rope', lab: 'rope', chapter: '1-1・1-2 繩波與週期波', title: '繩波賽跑', question: '甩得快一點，波會跑得比較快嗎？',
    goal: '分清楚「甩多快」和「波跑多快」是兩件事。', origin: 'node-N02',
    predict: {
      story: '兩條一模一樣的繩子，波波每秒甩 1 次，你每秒甩 2 次，同時開始。', q: '誰的波會先到終點？', setup: { f: 1 },
      opts: ['我的先到，因為我甩得快', '波波的先到', '同時到'], truth: 2,
      reveal: '甩得比較快，波峰變密了，但波前還是同時到。',
    },
    tries: ['把你的頻率調到 2 Hz，按「重新起跑」，看誰先到', '想辦法讓你的波先到終點', '點一下你的繩子，盯著橘色珠子 3 秒'],
    op: { text: '細繩、張力 4 N 都不准動。把波長調成 1.60 m。', setup: { f: 1, F: 4, mu: 'thin', race: false }, controls: ['f'], test: l => Math.abs(l.lam() - 1.6) < .02, hint: '先看波速是多少，再想 v = fλ：要多大的頻率，才會讓波長剛好 1.60 m？', done: '4 ÷ 2.5 = 1.60，你用 v = fλ 反推出頻率了。' },
    bank: [
      { stem: '在張力不變的均勻繩上產生小振幅波', back: 'table', hint: '先問：這條繩子有沒有改變？沒有的話，波速就不變。' },
      { stem: '一連續週期繩波向 +x 傳播', back: 'T', hint: '「每分鐘 12 次」要先換成「每秒幾次」。' },
      { stem: '一彈性繩上的正弦波向右行進', back: 'bead', hint: '想像盪鞦韆：在最高點和最低點，哪裡的速度最大？', bonus: true },
    ],
    vault: { spot: '捲起來的繩子', text: '繩子的標籤寫著：線密度 0.25 kg/m，用 16 N 的力拉緊。手每秒甩 2 次。', ask: '相鄰波峰相距幾公尺？', ans: 4, preset: { f: 1, F: 4, mu: 'thin', race: false }, back: '分兩步：先用 v = √(F/μ) 求波速，再用 v = fλ 求波長。' },
  },
  {
    id: 'string', lab: 'string', chapter: '1-4・1-5 疊加原理與駐波', title: '站著不走的波', question: '繩子一直抖，波形怎麼會停在原地？',
    goal: '找出什麼頻率會形成駐波，並由波腹數算出波長。', origin: 'node-N04',
    predict: {
      story: '把繩子一端綁在柱子上，手拿著另一端小小地抖。', q: '抖得越快，繩子的擺動就會越大嗎？', setup: { f: 1.4 },
      opts: ['對，越快擺動越大', '不對，只有某些頻率才會突然變大', '都一樣大'], truth: 1,
      reveal: '只有幾個特定的頻率，繩子才會大幅擺動。',
    },
    tries: ['慢慢調頻率，找到只有 1 個波腹的大擺動', '再找到 2 個波腹和 3 個波腹', '大幅擺動時，打開「拆開看兩列波」'],
    op: { text: '繩長 4.0 m、波速 10 m/s 不准動。做出 4 個波腹。', setup: { f: 1, L: 4, v: 10, split: false, env: true }, controls: ['f'], test: l => l.n() === 4, hint: '先算最低頻率 v ÷ 2L，再乘以 4。', done: '最低頻率 1.25 Hz，乘以 4 就是 5.00 Hz。' },
    bank: [
      { stem: '兩列波在繩上形成駐波', back: 'two', hint: '題目問的是「錯誤」的敘述。想想拆開後兩列波的方向。' },
      { stem: '彈性繩上兩反向行進的正弦波形成駐波', back: 'node', hint: '波形拉直的那一瞬間按暫停，想一想波腹是停住還是衝得最快？' },
      { stem: '一長 1.50 m、兩端固定的弦', back: 'fn', hint: '最低音頻就是基頻，此時整條弦只有一個波腹。', bonus: true },
    ],
    vault: { spot: '兩端綁好的長繩', text: '長 5.0 m 的繩子兩端固定，正在振動，數一數有 5 個波腹。', ask: '波長是幾公尺？', ans: 2, preset: { f: 5, L: 5, v: 10, split: false, env: true }, back: '每個波腹是半個波長，5 個波腹剛好 5.0 m。' },
  },
  {
    id: 'tube', lab: 'tube', chapter: '2-2・2-3 空氣柱與共鳴', title: '會唱歌的水管', question: '水面慢慢下降，聲音怎麼會突然變大？',
    goal: '用共鳴的位置，找出看不見的聲波波長。', origin: 'node-N12',
    predict: {
      story: '音叉在管口響著，水面慢慢下降。到了某個位置，聲音突然變大。', q: '水面繼續往下，會怎麼樣？', setup: { l: .06, f: 342 },
      opts: ['大聲只有那一次', '隔一段距離，會再大聲一次', '從那裡開始就一直很大聲'], truth: 1,
      reveal: '隔一段固定的距離，就會再大聲一次。這就是共鳴。',
    },
    tries: ['把水面往下拖，停在第一個大聲的位置', '同一支音叉，再找到第二個大聲的位置', '換一支音叉，也找出兩個位置'],
    op: { text: '用 456 Hz 音叉，在 1 公尺的管子裡找出全部的大聲位置。', setup: { f: 456, l: .06, sound: false, wave: true }, controls: ['l', 'sound', 'wave'], clear: l => { l.marks[456] = []; }, test: l => l.count(456) >= 3, prog: l => `已找到 ${l.count(456)} 個`, hint: 'λ = 342 ÷ 456 = 0.75 m。第一個在 λ/4，之後每次加 λ/2，加到超過 1 公尺為止。', done: '18.75、56.25、93.75 cm，一共 3 個。再加半個波長就超過管長了。' },
    bank: [
      { stem: '「共鳴空氣柱」實驗中的玻璃管', back: 'end', hint: '水面那一端是封住的還是打開的？管口呢？' },
      { stem: '共鳴管長 120 cm', back: 'diff', hint: '先把相鄰兩個長度相減，那是半個波長。' },
      { stem: '下列關於自然頻率與共振的敘述', back: 'quarter', hint: '題目問「錯誤」。共鳴的關鍵是頻率，還是振幅？', bonus: true },
    ],
    vault: { spot: '裝了水的玻璃管', text: '共鳴管長 100 cm，音叉 684 Hz，聲速 342 m/s，管口恰為波腹。', ask: '最多可以找到幾個共鳴位置？', ans: 4, preset: { f: 684, l: .06, sound: false, wave: true }, back: '先算 λ = v/f，再從 λ/4 開始，每次加 λ/2。' },
  },
  {
    id: 'light', lab: 'light', chapter: '3-1・3-2 折射與全反射', title: '逃不出去的光', question: '潛到水裡往上照手電筒，光一定照得出去嗎？',
    goal: '預測光往哪邊偏，並判斷什麼時候會全反射。', origin: 'node-N15',
    predict: {
      story: '你在水裡拿著手電筒，往水面照。先直直往上，再慢慢斜過去。', q: '光一定能照出水面嗎？', setup: { a: 25, top: 'air', bot: 'water', from: 'bot' },
      opts: ['一定可以', '太斜的時候會出不去', '永遠出不去'], truth: 1,
      reveal: '超過某個角度，光就全部被水面反射回水裡。',
    },
    tries: ['拖曳手電筒，慢慢加大角度，直到光出不去', '改成從空氣往水裡照，把角度拉到 75° 以上', '讓光從鑽石射向空氣，角度不到 30° 就全反射'],
    op: { text: '光線撞球：調整角度，依序打中 3 顆星星。最後一顆要靠全反射。', setup: { a: 5, top: 'air', bot: 'glass', from: 'bot' }, controls: ['a'], targets: [{ kind: 't', ang: 48.6 }, { kind: 't', ang: 22 }, { kind: 'r', ang: 55 }], test: l => l.hit >= 3, prog: l => `打中 ${Math.min(3, l.hit)} / 3`, hint: '前兩顆在空氣裡，要用折射光打；第三顆在玻璃這一側，入射角等於反射角。', done: '前兩顆靠折射，最後一顆靠全反射，三種角度都掌握了。' },
    bank: [
      { stem: '光由空氣斜射進入折射率 $n = 3/2$ 的玻璃', back: 'freq', hint: '看光束上的白色橫紋：每秒通過界面的數目，兩邊一樣嗎？' },
      { stem: '同一色光由鑽石（折射率約 2.4）', back: 'dia', hint: '臨界角越小，越容易超過它。' },
      { stem: '關於全反射，下列哪些敘述正確', back: 'two', hint: '全反射有兩個條件，缺一不可。', bonus: true },
    ],
    vault: { spot: '發光的玻璃磚', text: '光在玻璃（n = 1.5）裡射向空氣，四道光的入射角分別是 30°、40°、50°、60°。', ask: '有幾道光會全反射？', ans: 2, preset: { a: 30, top: 'air', bot: 'glass', from: 'bot' }, back: '先求臨界角：sin θc = 1 ÷ 1.5，再數有幾個角度超過它。' },
  },
  {
    id: 'lens', lab: 'lens', chapter: '3-4 薄透鏡成像', title: '顛倒的波波', question: '放大鏡拿遠一點，世界怎麼倒過來了？',
    goal: '由物體的位置，預測像在哪裡、是正是倒、變大變小。', origin: 'node-N16',
    predict: {
      story: '放大鏡拿遠一點，看到的波波是倒過來的。現在讓波波慢慢走近放大鏡。', q: '倒立的波波會怎麼變？', setup: { type: 'convex', f: 20, p: 40 },
      opts: ['越來越小', '大小不變', '越來越大'], truth: 2,
      reveal: '越靠近焦點，倒立的像越大，也離透鏡越遠。',
    },
    tries: ['把波波拖到 2F 外面，看像的樣子', '拖到 F 和 2F 之間', '拖到 F 裡面，做出正立放大的像', '換成凹透鏡，把波波到處拖拖看'],
    op: { text: '換一片焦距 12 cm 的凸透鏡。做出「剛好 2 倍大、倒立」的像。', setup: { type: 'convex', f: 12, p: 60 }, controls: ['p'], test: l => l.p.type === 'convex' && Math.abs(l.calc().m + 2) < .03, hint: '倒立放大的像，物體要在 F 和 2F 之間。看著放大率 m，把它調到 −2.00。', done: '物距 18 cm，像距 36 cm，剛好 2 倍。' },
    bank: [
      { stem: '凹透鏡置於空氣中，以近軸光線對實物成像', back: 'concave', hint: '回想凹透鏡任務：不管放哪裡，黃色標籤都寫什麼？' },
      { guide: 'N16', back: 'virtual', hint: '本課約定：實像的像距是正的。那負的呢？' },
    ],
    vault: { spot: '燭台前的透鏡', text: '高 10 cm 的物體，放在焦距 20 cm 的凸透鏡前 30 cm。像在鏡後 □0 公分的地方。', ask: '方框裡的數字是多少？', ans: 6, preset: { type: 'convex', f: 20, p: 40 }, back: '用 1/30 + 1/q = 1/20 求 q，或直接把波波拖到 30 cm。' },
  },
  {
    id: 'slit', lab: 'slit', chapter: '4-1 雙狹縫干涉', title: '光加光變暗', question: '兩道光疊在一起，怎麼反而變暗了？',
    goal: '用光程差判斷亮紋、暗紋，並預測條紋變寬或變窄。', origin: 'node-N19',
    predict: {
      story: '兩道光照到同一個屏幕，有些地方卻是全暗的，叫做暗紋。', q: '在暗紋的位置遮掉其中一道光，那裡會？', setup: { nm: 600, d: .2, L: 1, y: 1.9, cover: false },
      opts: ['還是全暗，光更少了', '反而變亮', '整個屏幕都變暗'], truth: 1,
      reveal: '少了一道光，沒得抵消，暗紋的位置反而變亮。',
    },
    tries: ['拖曳 P 點，停在一條暗紋的正中間', 'P 留在暗紋不動，遮住一條縫', '不遮了，想辦法讓亮紋間距超過 4.5 mm'],
    op: { text: '把相鄰亮紋間距調成 4.0 mm，再把 P 放到第 2 暗紋。', setup: { nm: 600, d: .3, L: 1, y: 0, cover: false }, controls: ['y', 'd', 'nm', 'L'], test: l => !l.p.cover && Math.abs(l.dy() - 4) < .06 && l.dark() && Math.floor(Math.abs(l.path())) === 1, prog: l => `間距 ${l.dy().toFixed(2)} mm，P 在${l.label()}`, hint: '只動 d 就能做到 4.0 mm。第 2 暗紋的光程差是 1.5 個波長，也就是 1.5 個間距。', done: '第 2 暗紋在 1.5 × 4.0 = 6.0 mm，位置完全吻合。' },
    bank: [
      { stem: '同相、單色光照射雙狹縫', back: 'rule', hint: '剛才停在亮紋時，光程差讀到多少？' },
      { stem: '雙狹縫干涉實驗中，若把狹縫間距', back: 'd', hint: '想想公式裡 d 在分子還是分母。' },
      { stem: '下列有關雙狹縫干涉條紋的敘述', back: 'dy', hint: '每個選項都先問：λ、L、d 哪一個變了？', bonus: true },
    ],
    vault: { spot: '雷射筆和狹縫片', text: '波長 500 nm 的光，通過間距 0.25 mm 的雙狹縫，屏幕在 1.5 m 外。', ask: '相鄰亮紋相距幾 mm？', ans: 3, preset: { nm: 600, d: .3, L: 1, y: 0, cover: false }, back: '用 Δy = Lλ/d，先把單位都換成公尺。' },
  },
];

/** 從原站題庫取題；找不到（例如題幹改寫過）就跳過，不自行補題 */
WL.questionsOf = L => {
  const bank = typeof questionBank !== 'undefined' ? questionBank : [], guide = typeof learningGuide !== 'undefined' ? learningGuide : {};
  return L.bank.map(b => {
    if (b.guide) { const c = guide[b.guide] && guide[b.guide].check; return c && { back: b.back, key: 'guide:' + b.guide, q: { q: c.q, type: 'single', opts: c.opts.map((t, i) => ({ t: `(${'ABCDE'[i]}) ${t}`, c: i === c.answer ? 1 : 0, why: i === c.answer ? '' : '這個說法和本課的符號約定不合。' })), exp: c.explanation }, hint: b.hint, record: false }; }
    const q = bank.find(x => x.q.startsWith(b.stem)); return q && { back: b.back, key: b.stem, q, hint: b.hint, bonus: b.bonus, record: true };
  }).filter(Boolean);
};
