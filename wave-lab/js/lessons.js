/*
 * lessons.js：六關的教學腳本。只改文字、任務、題目時，改這個檔案就好。
 *   predict  ① 先猜：情境問題，沒有對錯，之後會拿來和實驗結果比較
 *   missions ② 動手玩：test(lab) 回傳 true 就打勾
 *   concept  ③ 找規律：由操作結果選出規律，選對才揭露公式
 *   op       ④ 挑戰：在實驗台上達成指定條件；bank：題庫題目的題幹開頭（內容取自 wave-optics/data/questionBank.js）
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
    controls: null,
    missions: [
      { id: 'tie', text: '把你的頻率調到 2 Hz，按「重新起跑」，看誰先到', test: l => l.seen.tie, tip: '只動頻率，張力和繩子先不要改。' },
      { id: 'win', text: '想辦法讓你的波先到終點', test: l => l.seen.win, tip: '頻率沒有用的話，試試改變繩子本身的狀態。' },
      { id: 'bead', text: '點一下你的繩子，盯著橘色珠子 3 秒', test: l => l.seen.bead, tip: '看它有沒有跟著波往右邊跑。' },
    ],
    concept: [
      { q: '剛才能讓波跑得比較快的，是哪一種操作？', opts: ['把繩子拉緊一點', '甩得更快', '點珠子'], ans: 0, no: '回想一下：頻率變 2 倍時，兩條繩子同時到達。', rule: '波速由繩子決定：張力 $F$ 越大越快，線密度 $\\mu$ 越大越慢。', f: '$v=\\sqrt{\\frac{F}{\\mu}}$', live: l => `目前：√(${l.p.F} ÷ ${l.p.mu === 'thin' ? '0.25' : '1.0'}) = ${l.v().toFixed(2)} m/s` },
      { q: '波速不變，頻率變成 2 倍，波長會怎樣？', opts: ['變成 2 倍', '變成一半', '不變'], ans: 1, no: '把頻率滑桿來回拉，看畫面下方藍色的 λ 尺寸線。', rule: '頻率由手決定、波速由繩子決定，波長是被兩者決定的那一個。', f: '$v=f\\lambda$', live: l => `目前：${l.p.f.toFixed(1)} × ${l.lam().toFixed(2)} = ${l.v().toFixed(2)} m/s` },
      { q: '橘色珠子怎麼動？', opts: ['跟著波往右跑', '只在原地上下振動', '完全不動'], ans: 1, no: '再點一次珠子，看它的左右位置有沒有改變。', rule: '波把能量往前傳，繩子上的質點留在原地上下振動。', f: '' },
    ],
    op: { text: '細繩、張力 4 N 都不准動。把波長調成 1.60 m。', setup: { f: 1, F: 4, mu: 'thin', race: false }, controls: ['f'], test: l => Math.abs(l.lam() - 1.6) < .02, hint: '先看波速是多少，再想 v = fλ：要多大的頻率，才會讓波長剛好 1.60 m？', done: '4 ÷ 2.5 = 1.60，你用 v = fλ 反推出頻率了。' },
    bank: [
      { stem: '在張力不變的均勻繩上產生小振幅波', hint: '先問：這條繩子有沒有改變？沒有的話，波速就不變。' },
      { stem: '一連續週期繩波向 +x 傳播', hint: '「每分鐘 12 次」要先換成「每秒幾次」。' },
      { stem: '一彈性繩上的正弦波向右行進', hint: '想像盪鞦韆：在最高點和最低點，哪裡的速度最大？', bonus: true },
    ],
    vault: { spot: '捲起來的繩子', text: '繩子的標籤寫著：位置圖上相鄰波峰相距 0.80 m；同一質點的時間圖上，相鄰波峰相隔 0.20 s。', ask: '繩波的波速是幾 m/s？', ans: 4, preset: { f: 5, F: 4, mu: 'thin', race: false }, back: '先由 T = 0.20 s 算出 f，再用 v = fλ。' },
  },
  {
    id: 'string', lab: 'string', chapter: '1-4・1-5 疊加原理與駐波', title: '站著不走的波', question: '繩子一直抖，波形怎麼會停在原地？',
    goal: '找出什麼頻率會形成駐波，並由波腹數算出波長。', origin: 'node-N04',
    predict: {
      story: '把繩子一端綁在柱子上，手拿著另一端小小地抖。', q: '抖得越快，繩子的擺動就會越大嗎？', setup: { f: 1.4 },
      opts: ['對，越快擺動越大', '不對，只有某些頻率才會突然變大', '都一樣大'], truth: 1,
      reveal: '只有幾個特定的頻率，繩子才會大幅擺動。',
    },
    missions: [
      { id: 'one', text: '慢慢調頻率，找到只有 1 個波腹的大擺動', test: l => l.got[1], tip: '從最小的頻率開始，一次按一下「+」。' },
      { id: 'more', text: '再找到 2 個波腹和 3 個波腹', test: l => l.got[2] && l.got[3], tip: '找到第一個之後，猜猜看下一個會在幾 Hz。' },
      { id: 'split', text: '大幅擺動時，打開「拆開看兩列波」', test: l => l.seen.splitRes, tip: '先調到任一個有波腹的頻率，再打開開關；按慢動作會更清楚。' },
    ],
    concept: [
      { q: '拆開之後，看到兩列什麼樣的波？', opts: ['都往右走', '一列往右、一列往左', '兩列都不動'], ans: 1, no: '打開「拆開看兩列波」，按「慢動作」，分別盯著藍色和橘色虛線。', rule: '頻率、波長、振幅相同，方向相反的兩列波相加，就成了駐波。', f: '' },
      { q: '相鄰兩個不動的點（波節），距離是多少？', opts: ['一個波長 λ', '半個波長 λ/2', '四分之一波長 λ/4'], ans: 1, no: '看下方藍色尺寸線，再和上面的波長 λ 比一比。', rule: '每個波腹占半個波長，所以數波腹就能算波長。', f: '$L=n\\frac{\\lambda}{2}$', live: l => l.n() ? `目前：${l.n()} 個波腹，${l.p.L} = ${l.n()} × ${(l.lam() / 2).toFixed(2)} m` : '調到有波腹的頻率，這裡會出現數字。' },
      { q: '1、2、3 個波腹的頻率，比例是？', opts: ['1：2：3', '1：3：5', '1：4：9'], ans: 0, no: '回去看找到 1 個、2 個、3 個波腹時，頻率各是多少。', rule: '兩端固定時，能共振的頻率是最低頻率的整數倍。', f: '$f_n=\\frac{nv}{2L}$', live: l => `目前這條繩的最低頻率：${l.p.v} ÷ (2 × ${l.p.L}) = ${l.f1().toFixed(2)} Hz` },
    ],
    op: { text: '繩長 4.0 m、波速 10 m/s 不准動。做出 4 個波腹。', setup: { f: 1, L: 4, v: 10, split: false, env: true }, controls: ['f'], test: l => l.n() === 4, hint: '先算最低頻率 v ÷ 2L，再乘以 4。', done: '最低頻率 1.25 Hz，乘以 4 就是 5.00 Hz。' },
    bank: [
      { stem: '兩列波在繩上形成駐波', hint: '題目問的是「錯誤」的敘述。想想拆開後兩列波的方向。' },
      { stem: '彈性繩上兩反向行進的正弦波形成駐波', hint: '波形拉直的那一瞬間按暫停，想一想波腹是停住還是衝得最快？' },
      { stem: '一長 1.50 m、兩端固定的弦', hint: '最低音頻就是基頻，此時整條弦只有一個波腹。', bonus: true },
    ],
    vault: { spot: '兩端綁好的長繩', text: '長 5.0 m 的繩子兩端固定，正在振動，數一數有 5 個波腹。', ask: '波長是幾公尺？', ans: 2, preset: { f: 5, L: 5, v: 10, split: false, env: true }, back: '每個波腹是半個波長，5 個波腹剛好 5.0 m。' },
  },
  {
    id: 'tube', lab: 'tube', chapter: '2-2・2-3 空氣柱與共鳴', title: '會唱歌的水管', question: '水面慢慢下降，聲音怎麼會突然變大？',
    goal: '用共鳴的位置，找出看不見的聲波波長。', origin: 'node-N12',
    predict: {
      story: '音叉在管口響著，水面慢慢下降。到了某個位置，聲音突然變大。', q: '水面繼續往下，會怎麼樣？', after: 'second', setup: { l: .06, f: 342 },
      opts: ['大聲只有那一次', '隔一段距離，會再大聲一次', '從那裡開始就一直很大聲'], truth: 1,
      reveal: '隔一段固定的距離，就會再大聲一次。這就是共鳴。',
    },
    missions: [
      { id: 'first', text: '把水面往下拖，停在第一個大聲的位置', test: l => l.count(342) >= 1 || l.count(456) >= 1 || l.count(684) >= 1, tip: '看波波的表情，或打開聲音用耳朵找。停住一下就會做記號。' },
      { id: 'second', text: '同一支音叉，再找到第二個大聲的位置', test: l => [342, 456, 684].some(f => l.count(f) >= 2), tip: '繼續往下，水面還要降不少。' },
      { id: 'other', text: '換一支音叉，也找出兩個位置', test: l => [342, 456, 684].filter(f => l.count(f) >= 2).length >= 2, tip: '先猜：頻率變高，兩個位置會靠近還是分開？' },
    ],
    concept: [
      { q: '看管子裡的空氣：水面那一端的空氣怎麼動？', opts: ['動得最厲害', '幾乎不動'], ans: 1, no: '按「慢動作」，比較靠近水面和靠近管口的小圓點。', rule: '水面擋住空氣，是位移的波節；管口的空氣動得最大，是波腹。這就是一端封閉的「閉管」。', f: '' },
      { q: '相鄰兩個大聲位置的差，和這支音叉的波長比起來？', opts: ['差 = 一個波長', '差 = 半個波長', '差 = 四分之一波長'], ans: 1, no: '拿刻度旁的兩個橘色數字相減，再和下方的波長 λ 比較。', rule: '相鄰共鳴長度的差就是半個波長。用「差」來算，可以避開管口修正的影響。', f: '$\\ell_2-\\ell_1=\\frac{\\lambda}{2}$', live: l => { const m = l.marks[l.p.f]; return m.length > 1 ? `目前：${(m[1] * 100).toFixed(1)} − ${(m[0] * 100).toFixed(1)} = ${((m[1] - m[0]) * 100).toFixed(1)} cm，λ = ${(l.lam() * 100).toFixed(1)} cm` : '先用這支音叉找出兩個位置，這裡就會幫你相減。'; } },
      { q: '第一個大聲位置，空氣柱裝得下幾個波長？', opts: ['四分之一個', '半個', '一整個'], ans: 0, no: '從波節（水面）到波腹（管口），是多少個波長？', rule: '閉管的空氣柱長度是四分之一波長的奇數倍時，就會共鳴。', f: '$\\ell=\\frac{m\\lambda}{4}\\text{，}m=1,3,5\\dots$', live: l => `這支音叉：λ/4 = ${(l.lam() * 25).toFixed(1)} cm` },
    ],
    op: { text: '用 456 Hz 音叉，在 1 公尺的管子裡找出全部的大聲位置。', setup: { f: 456, l: .06, sound: false, wave: true }, controls: ['l', 'sound', 'wave'], clear: l => { l.marks[456] = []; }, test: l => l.count(456) >= 3, prog: l => `已找到 ${l.count(456)} 個`, hint: 'λ = 342 ÷ 456 = 0.75 m。第一個在 λ/4，之後每次加 λ/2，加到超過 1 公尺為止。', done: '18.75、56.25、93.75 cm，一共 3 個。再加半個波長就超過管長了。' },
    bank: [
      { stem: '「共鳴空氣柱」實驗中的玻璃管', hint: '水面那一端是封住的還是打開的？管口呢？' },
      { stem: '共鳴管長 120 cm', hint: '先把相鄰兩個長度相減，那是半個波長。' },
      { stem: '下列關於自然頻率與共振的敘述', hint: '題目問「錯誤」。共鳴的關鍵是頻率，還是振幅？', bonus: true },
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
    missions: [
      { id: 'tir', text: '拖曳手電筒，慢慢加大角度，直到光出不去', test: l => l.seen.tir, tip: '抓住黑色的手電筒往左邊拉。' },
      { id: 'rev', text: '改成從空氣往水裡照，把角度拉到 75° 以上', test: l => l.seen.reverse, tip: '「光從哪裡來」選「上方射出」。這次會不會全反射？' },
      { id: 'dia', text: '讓光從鑽石射向空氣，角度不到 30° 就全反射', test: l => l.seen.diamond, tip: '下方換成鑽石、上方是空氣，光從下方射出。' },
    ],
    concept: [
      { q: '光從水裡斜斜射進空氣，折射光會？', opts: ['偏離法線', '偏向法線', '方向不變'], ans: 0, no: '比較兩個角度：橘色的入射角和藍色的折射角，哪個大？', rule: '折射率小的那一邊，角度比較大。角度都從法線量起。', f: '$n_1\\sin\\theta_1=n_2\\sin\\theta_2$', live: l => { const c = l.calc(); return c.tir ? '現在是全反射，沒有折射光。' : `目前：${c.n1} × sin ${l.p.a}° = ${c.n2} × sin ${c.b.toFixed(1)}°`; } },
      { q: '光從空氣射進水，入射角 80°，會全反射嗎？', opts: ['會，角度夠大了', '不會，方向不對'], ans: 1, no: '試試看：選「上方射出」，把角度拉到底。', rule: '全反射要同時符合兩個條件：由折射率大的射向小的，而且入射角大於臨界角。', f: '' },
      { q: '鑽石和水相比，誰的臨界角比較小？', opts: ['鑽石', '水', '一樣'], ans: 0, no: '把下方換成鑽石和水，比較「臨界角」的讀數。', rule: '折射率越大，臨界角越小，光越容易被關在裡面。所以鑽石看起來特別閃。', f: '$\\sin\\theta_c=\\frac{n_2}{n_1}$', live: l => { const c = l.calc(); return c.tc == null ? '這個方向沒有臨界角。' : `目前：${c.n2} ÷ ${c.n1}，θc = ${c.tc.toFixed(1)}°`; } },
    ],
    op: { text: '光線撞球：調整角度，依序打中 3 顆星星。最後一顆要靠全反射。', setup: { a: 5, top: 'air', bot: 'glass', from: 'bot' }, controls: ['a'], targets: [{ kind: 't', ang: 48.6 }, { kind: 't', ang: 22 }, { kind: 'r', ang: 55 }], test: l => l.hit >= 3, prog: l => `打中 ${Math.min(3, l.hit)} / 3`, hint: '前兩顆在空氣裡，要用折射光打；第三顆在玻璃這一側，入射角等於反射角。', done: '前兩顆靠折射，最後一顆靠全反射，三種角度都掌握了。' },
    bank: [
      { stem: '光由空氣斜射進入折射率 $n = 3/2$ 的玻璃', hint: '看光束上的白色橫紋：每秒通過界面的數目，兩邊一樣嗎？' },
      { stem: '同一色光由鑽石（折射率約 2.4）', hint: '臨界角越小，越容易超過它。' },
      { stem: '關於全反射，下列哪些敘述正確', hint: '全反射有兩個條件，缺一不可。', bonus: true },
    ],
    vault: { spot: '發光的玻璃磚', text: '光在玻璃（n = 1.5）裡射向空氣，四道光的入射角分別是 30°、40°、50°、60°。', ask: '有幾道光會全反射？', ans: 2, preset: { a: 30, top: 'air', bot: 'glass', from: 'bot' }, back: '先求臨界角：sin θc = 1 ÷ 1.5，再數有幾個角度超過它。' },
  },
  {
    id: 'lens', lab: 'lens', chapter: '3-4 薄透鏡成像', title: '顛倒的波波', question: '放大鏡拿遠一點，世界怎麼倒過來了？',
    goal: '由物體的位置，預測像在哪裡、是正是倒、變大變小。', origin: 'node-N16',
    predict: {
      story: '放大鏡拿遠一點，看到的波波是倒過來的。現在讓波波慢慢走近放大鏡。', q: '倒立的波波會怎麼變？', after: 'mid', setup: { type: 'convex', f: 20, p: 40 },
      opts: ['越來越小', '大小不變', '越來越大'], truth: 2,
      reveal: '越靠近焦點，倒立的像越大，也離透鏡越遠。',
    },
    missions: [
      { id: 'far', text: '把波波拖到 2F 外面，看像的樣子', test: l => l.seen.far, tip: '按住左邊的波波往左拉。' },
      { id: 'mid', text: '拖到 F 和 2F 之間', test: l => l.seen.mid, tip: '像變大還是變小？往外跑還是往內跑？' },
      { id: 'near', text: '拖到 F 裡面，做出正立放大的像', test: l => l.seen.near, tip: '物距要比焦距還小。這就是平常用放大鏡的方式。' },
      { id: 'concave', text: '換成凹透鏡，把波波到處拖拖看', test: l => l.seen.concave, tip: '不管放哪裡，像有什麼共同點？' },
    ],
    concept: [
      { q: '從很遠的地方慢慢靠近焦點，倒立的像會？', opts: ['變大，而且離透鏡越來越遠', '變小，而且靠近透鏡', '大小不變'], ans: 0, no: '換回凸透鏡，把波波從最左邊慢慢拖到 F，看右邊的像。', rule: '物體在焦點外時，光真的會交會，成倒立的實像，可以用紙屏接到。', f: '$\\frac{1}{p}+\\frac{1}{q}=\\frac{1}{f}$', live: l => { const c = l.calc(); return isFinite(c.q) ? `目前：1/${l.p.p} + 1/${c.q < 0 ? '(' + c.q.toFixed(1) + ')' : c.q.toFixed(1)} = 1/${c.f < 0 ? '(' + c.f + ')' : c.f}` : '物體剛好在焦點上，沒有像。'; } },
      { q: '波波在焦點裡面時，虛線代表什麼？', opts: ['真的有光走過去', '光的反向延長線'], ans: 1, no: '看光點有沒有沿著虛線走。', rule: '光沒有真的交會，是眼睛沿著光往回看，覺得那裡有東西。這是正立放大的虛像，像距 $q$ 是負的。', f: '' },
      { q: '凹透鏡的像，有什麼不變的特性？', opts: ['永遠正立、縮小、虛像', '永遠倒立、縮小、實像', '有時正有時倒'], ans: 0, no: '換成凹透鏡，把物距從最大拉到最小，看畫面下方的黃色標籤。', rule: '凹透鏡不管物體在哪裡，都成正立縮小的虛像。', f: '$m=-\\frac{q}{p}$', live: l => { const c = l.calc(); return isFinite(c.m) ? `目前放大率 m = ${c.m.toFixed(2)}（${l.kind()}）` : ''; } },
    ],
    op: { text: '凸透鏡焦距固定 20 cm。做出「剛好 2 倍大、倒立」的像。', setup: { type: 'convex', f: 20, p: 60 }, controls: ['p'], test: l => l.p.type === 'convex' && Math.abs(l.calc().m + 2) < .03, hint: '倒立放大的像，物體要在 F 和 2F 之間。看著放大率 m，把它調到 −2.00。', done: '物距 30 cm，像距 60 cm，剛好 2 倍。' },
    bank: [
      { stem: '凹透鏡置於空氣中，以近軸光線對實物成像', hint: '回想凹透鏡任務：不管放哪裡，黃色標籤都寫什麼？' },
      { guide: 'N16', hint: '本課約定：實像的像距是正的。那負的呢？' },
    ],
    vault: { spot: '燭台前的透鏡', text: '高 10 cm 的物體，放在焦距 20 cm 的凸透鏡前 30 cm。像在鏡後 □0 公分的地方。', ask: '方框裡的數字是多少？', ans: 6, preset: { type: 'convex', f: 20, p: 40 }, back: '用 1/30 + 1/q = 1/20 求 q，或直接把波波拖到 30 cm。' },
  },
  {
    id: 'slit', lab: 'slit', chapter: '4-1 雙狹縫干涉', title: '光加光變暗', question: '兩道光疊在一起，怎麼反而變暗了？',
    goal: '用光程差判斷亮紋、暗紋，並預測條紋變寬或變窄。', origin: 'node-N19',
    predict: {
      story: '兩道光照到同一個屏幕，有些地方卻是全暗的，叫做暗紋。', q: '在暗紋的位置遮掉其中一道光，那裡會？', after: 'cover', setup: { nm: 600, d: .2, L: 1, y: 1.9, cover: false },
      opts: ['還是全暗，光更少了', '反而變亮', '整個屏幕都變暗'], truth: 1,
      reveal: '少了一道光，沒得抵消，暗紋的位置反而變亮。',
    },
    missions: [
      { id: 'dark', text: '拖曳 P 點，停在一條暗紋的正中間', test: l => l.seen.dark, tip: '看畫面下方：兩個波什麼時候會互相抵消？' },
      { id: 'cover', text: 'P 留在暗紋不動，遮住一條縫', test: l => l.seen.cover, tip: '看右下角「P 的亮度」有沒有變。' },
      { id: 'wide', text: '不遮了，想辦法讓亮紋間距超過 4.5 mm', test: l => l.seen.wide && !l.p.cover, tip: '縫距、波長、屏幕距離，一次只動一個，看條紋變寬或變窄。' },
    ],
    concept: [
      { q: '在第 1 暗紋，兩道光走的路差多少？', opts: ['差半個波長', '差一個波長', '一樣長'], ans: 0, no: '把 P 拖到離中央最近的暗紋，讀左下的「光程差」。', rule: '差半個波長，剛好波峰遇到波谷，互相抵消。遮住一道光就沒得抵消，暗點反而變亮。', f: '$\\Delta\\ell=(m-\\frac{1}{2})\\lambda$', live: l => `目前光程差：${Math.abs(l.path()).toFixed(2)} λ（${l.label()}）` },
      { q: '那亮紋呢？光程差要是？', opts: ['半波長的奇數倍', '波長的整數倍', '一定要是 0'], ans: 1, no: '拖到不同的亮紋，讀讀看光程差：0、1.00、2.00…', rule: '差整數個波長，波峰遇到波峰，互相加強。', f: '$\\Delta\\ell=n\\lambda$', live: l => `目前光程差：${Math.abs(l.path()).toFixed(2)} λ（${l.label()}）` },
      { q: '兩縫靠近一點（d 變小），條紋會？', opts: ['變窄', '變寬', '不變'], ans: 1, no: '只動「兩縫間距 d」，看屏幕上的條紋。', rule: '縫越近，條紋越寬；波長越長、屏幕越遠，條紋也越寬。', f: '$\\Delta y=\\frac{L\\lambda}{d}$', live: l => `目前：${l.p.L} m × ${l.p.nm} nm ÷ ${l.p.d} mm = ${l.dy().toFixed(2)} mm` },
    ],
    op: { text: '把相鄰亮紋間距調成 4.0 mm，再把 P 放到第 2 暗紋。', setup: { nm: 600, d: .3, L: 1, y: 0, cover: false }, controls: ['y', 'd', 'nm', 'L'], test: l => !l.p.cover && Math.abs(l.dy() - 4) < .06 && l.dark() && Math.floor(Math.abs(l.path())) === 1, prog: l => `間距 ${l.dy().toFixed(2)} mm，P 在${l.label()}`, hint: '只動 d 就能做到 4.0 mm。第 2 暗紋的光程差是 1.5 個波長，也就是 1.5 個間距。', done: '第 2 暗紋在 1.5 × 4.0 = 6.0 mm，位置完全吻合。' },
    bank: [
      { stem: '同相、單色光照射雙狹縫', hint: '剛才停在亮紋時，光程差讀到多少？' },
      { stem: '雙狹縫干涉實驗中，若把狹縫間距', hint: '想想公式裡 d 在分子還是分母。' },
      { stem: '下列有關雙狹縫干涉條紋的敘述', hint: '每個選項都先問：λ、L、d 哪一個變了？', bonus: true },
    ],
    vault: { spot: '雷射筆和狹縫片', text: '波長 600 nm 的光，通過間距 0.20 mm 的雙狹縫，屏幕在 1.0 m 外。', ask: '相鄰亮紋相距幾 mm？', ans: 3, preset: { nm: 600, d: .3, L: 1, y: 0, cover: false }, back: '用 Δy = Lλ/d，先把單位都換成公尺。' },
  },
];

/** 從原站題庫取題；找不到（例如題幹改寫過）就跳過，不自行補題 */
WL.questionsOf = L => {
  const bank = typeof questionBank !== 'undefined' ? questionBank : [], guide = typeof learningGuide !== 'undefined' ? learningGuide : {};
  return L.bank.map(b => {
    if (b.guide) { const c = guide[b.guide] && guide[b.guide].check; return c && { key: 'guide:' + b.guide, q: { q: c.q, type: 'single', opts: c.opts.map((t, i) => ({ t: `(${'ABCDE'[i]}) ${t}`, c: i === c.answer ? 1 : 0, why: i === c.answer ? '' : '這個說法和本課的符號約定不合。' })), exp: c.explanation }, hint: b.hint, record: false }; }
    const q = bank.find(x => x.q.startsWith(b.stem)); return q && { key: b.stem, q, hint: b.hint, bonus: b.bonus, record: true };
  }).filter(Boolean);
};
