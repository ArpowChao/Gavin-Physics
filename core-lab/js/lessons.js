/*
 * lessons.js：高一必修八關的外框。逐步教學的內容在 teach.js；欄位說明見 wave-lab/js/lessons.js。
 * 題目取自 gsat/data/questionBank.js（以題幹開頭比對）。
 */
WL.lessons = [
  {
    id: 'coulomb', lab: 'coulomb', chapter: '2-3 靜電力', title: '電荷的推與拉', question: '兩個電荷離遠一倍，力會剩一半嗎？', goal: '看出靜電力和電量、距離的關係。', origin: 'node-N19',
    predict: { story: '兩顆帶電的球互相推來推去。現在把它們的距離拉開成 2 倍。', q: '推力會變成原來的多少？', setup: {}, opts: ['剩一半', '剩四分之一', '沒有變'], truth: 1, reveal: '距離變 2 倍，力只剩四分之一。' },
    tries: ['把乙球換成負電，看箭頭方向', '甲、乙電量差很多時，比較兩邊受的力', '距離從 1 格拉到 6 格，看力掉得多快'],
    op: { text: '兩球各帶 1 份電，現在相距 6 格。只能動距離，讓力變成原來的 4 倍。', setup: { q1: 1, q2: 1, r: 6 }, controls: ['r'], test: l => Math.abs(l.F() - 4) < .01, prog: l => `現在的力是原來的 ${l.F().toFixed(1)} 倍`, hint: '力和距離的平方成反比。要變 4 倍，距離要變成原來的幾分之一？', done: '6 格變 3 格，距離剩一半，力就變成 4 倍。' },
    bank: [{ stem: '關於兩點電荷間的庫侖靜電力', back: 'law', hint: '分兩部分檢查：和電量是「乘積」還是「和」？和距離是幾次方？' }, { stem: '帶電量 $+4Q$ 的甲球', back: 'pair', hint: '兩個力是同一件事的兩面，想想作用力和反作用力。' }, { stem: '比較「靜電力」與「萬有引力」', back: 'grav', hint: '電荷有正有負，質量有負的嗎？', bonus: true }],
    vault: { spot: '兩顆帶電球', text: '兩顆帶電球互相吸引。後來一顆的電量變 4 倍，另一顆變 2 倍，距離也變成 2 倍。', ask: '力變成原來的幾倍？', ans: 2, preset: { q1: 1, q2: -1, r: 2 }, back: '電量的部分是 4 × 2，距離的部分要除以 2 的平方。' },
  },
  {
    id: 'graph', lab: 'graph', chapter: '3-1 物體運動的描述', title: '會說話的圖', question: '車子停下的那一瞬間，加速度也是零嗎？', goal: '從 v–t 圖讀出速度、加速度和位移。', origin: 'node-N03',
    predict: { story: '水宮鳥往前衝，每秒慢一點，停了一下，然後開始倒退。', q: '速度剛好是零的那一瞬間，加速度是？', setup: {}, opts: ['也是零，因為停住了', '不是零', '不一定，要看車子多重'], truth: 1, reveal: '速度是零，但加速度一直都在，所以車子才會接著倒退。' },
    tries: ['加速度設成 0，看圖線的樣子', '起始速度 8、加速度 −2，看車子怎麼跑', '拖曳圖上的時間，對照車子的位置'],
    op: { text: '起始速度固定 2 m/s。調整加速度，讓車子第 4 秒時離起點 24 m。', setup: { v0: 2, a: 0, t: 4, still: true }, controls: ['a'], test: l => Math.abs(l.x(4) - 24) < .05 && Math.abs(l.p.t - 4) < .05, prog: l => `第 4 秒離起點 ${l.x(4).toFixed(0)} m`, hint: '看圖線下方的面積：底是 4 秒，要讓梯形面積等於 24。', done: '加速度 2 m/s²。梯形面積（2 + 10）× 4 ÷ 2 = 24。' },
    bank: [{ stem: '在 $v-t$ 圖（縱軸速度', back: 'slope', hint: '斜率 = 縱軸的變化 ÷ 橫軸的變化。' }, { stem: '將球鉛直上拋', back: 'top', hint: '把它想成剛才那台會倒退的車。圖線穿過橫軸時，斜率有變嗎？' }],
    vault: { spot: '測速儀表', text: '一台車從靜止出發，每秒加速 2 m/s，共跑了 3 秒。', ask: '離起點幾公尺？', ans: 9, preset: { v0: 0, a: 1, t: 0, still: true }, back: '3 秒時速度是 6 m/s。圖線下方是三角形，面積 = 底 × 高 ÷ 2。' },
  },
  {
    id: 'force', lab: 'force', chapter: '3-2 牛頓運動定律', title: '推車大挑戰', question: '推力和阻力一樣大，車子會停下來嗎？', goal: '用合力判斷物體會加速、減速還是維持原樣。', origin: 'node-N04',
    predict: { story: '車子正在往前跑。推它的力和擋它的力剛好一樣大。', q: '接下來車子會？', setup: {}, opts: ['慢慢停下來', '馬上停住', '用同樣的速率一直跑'], truth: 2, reveal: '合力是零，速率不變，車子一直用原來的速率前進。' },
    tries: ['不推也不擋，給它一個起始速度', '同樣的力，換不同質量的車', '打開摩擦，看車子多久停下來'],
    op: { text: '車子 4 kg，左邊有 6 N 的力擋著。調整向右的力，讓加速度剛好是 2 m/s²，方向向右。', setup: { m: 4, L: 6, R: 0, v0: 0, fric: false, mode: 'cart' }, controls: ['R'], test: l => l.p.m === 4 && l.p.L === 6 && l.net() === 8, hint: '先算需要多少合力：F = 4 × 2。再加上要抵消的 6 N。', done: '合力要 8 N，加上抵消的 6 N，所以要推 14 N。' },
    bank: [{ stem: '關於牛頓第一運動定律（慣性定律）', back: 'inertia', hint: '回想冰面上沒有人推的車子。' }, { stem: '公車緊急煞車時', back: 'inertia', hint: '先問：有沒有真的「誰」在推乘客？' }, { stem: '起重機以繩索吊起', back: 'bal', hint: '等速的時候，合力是多少？', bonus: true }],
    vault: { spot: '推進器', text: '2 kg 的物體在光滑平面上，同時受到向右 12 N 和向左 2 N 的力。', ask: '加速度是幾 m/s²？', ans: 5, preset: { R: 4, L: 0, m: 2, mode: 'cart' }, back: '方向相反要相減，先求合力，再除以質量。' },
  },
  {
    id: 'orbit', lab: 'orbit', chapter: '3-3 天體運動', title: '繞著太陽跑', question: '行星靠近太陽時，會跑得比較快嗎？', goal: '用克卜勒三定律描述行星怎麼繞太陽。', origin: 'node-N07',
    predict: { story: '行星的軌道不是正圓，有時離太陽近，有時離太陽遠。', q: '離太陽比較近的時候，行星跑得？', setup: {}, opts: ['比較快', '比較慢', '一樣快'], truth: 0, reveal: '離太陽越近，跑得越快。' },
    tries: ['把軌道調到最扁，看行星的快慢', '關掉太陽的引力', '半徑 1 格和 4 格，比較繞一圈的時間'],
    op: { text: '調整軌道的形狀，讓行星在近日點的速率剛好是遠日點的 3 倍。', setup: { a: 2.5, e: 0, sect: false, grav: true }, controls: ['e'], test: l => Math.abs(l.ratio() - 3) < .05, hint: '軌道越扁，近日點越近、遠日點越遠，速率差越多。看著下面的倍數調。', done: '這時遠日點的距離剛好也是近日點的 3 倍：遠 3 倍，慢 3 倍。' },
    bank: [{ stem: '關於克卜勒第一定律', back: 'focus', hint: '太陽在橢圓的正中央嗎？' }, { stem: '依克卜勒第二定律', back: 'area', hint: '相同時間、相同面積：離得近時要怎麼跑才補得回來？' }, { stem: '太空人在繞地球軌道上', back: 'free', hint: '如果真的沒有引力，太空站會怎麼飛？' }, { stem: '兩人造衛星甲、乙', back: 'slow', hint: '軌道越大，繞一圈越久，跑得越慢。', bonus: true }],
    vault: { spot: '星圖', text: '有一顆行星繞太陽一圈要 8 年。地球離太陽的距離當作 1。', ask: '它離太陽的距離是多少？', ans: 4, preset: { a: 1, e: 0 }, back: 'T² = 8 × 8 = 64，什麼數的三次方是 64？' },
  },
  {
    id: 'induct', lab: 'induct', chapter: '4-1・4-2 電與磁', title: '電和磁變魔術', question: '沒有電池，線圈怎麼會有電？', goal: '知道什麼時候會有感應電流，以及電流的方向。', origin: 'node-N21',
    predict: { story: '把一根很強的磁鐵放進線圈裡，然後放著不動。線圈沒有接電池。', q: '線圈裡會有電流嗎？', setup: {}, opts: ['會，磁鐵越強電流越大', '不會，磁鐵要動才會有', '不管怎樣都不會有'], truth: 1, reveal: '磁鐵不動就沒有電流；推進去或拉出來的時候才有。' },
    tries: ['慢慢推和快速推，比較指針', '換成 S 極再推一次', '用手拖著磁鐵來回動'],
    op: { text: '現在 S 極朝著線圈。想辦法讓指針往「右」偏。', setup: { mode: 'coil', pole: 'S', x: -2.9, spd: 'fast' }, controls: ['in', 'out', 'spd'], test: l => !!(l.act && l.act.done && l.act.sign > 0 && l.act.pole === 'S'), hint: 'N 極推進去時是往右偏。換成 S 極，方向會相反；推改成拉，方向也會相反。', done: 'S 極拉出來，兩次相反剛好轉回來，指針就往右了。' },
    bank: [{ stem: '根據法拉第電磁感應定律', back: 'cond', hint: '關鍵是「有磁場」還是「磁場有變化」？' }, { stem: '悠遊卡沒有電池', back: 'cond', hint: '卡片裡有線圈。讀卡機要提供什麼，線圈才會有電流？' }, { stem: '一長直導線通有向北的電流', back: 'rev', hint: '電流反過來時，剛才的磁針怎麼了？', bonus: true }],
    vault: { spot: '線圈和磁鐵', text: '① 磁鐵放在線圈裡不動　② 磁鐵推進線圈　③ 磁鐵從線圈拉出來　④ 磁鐵不動，線圈自己靠過去。', ask: '有幾種情況會產生感應電流？', ans: 3, preset: { mode: 'coil', pole: 'N', x: -2.9 }, back: '只要穿過線圈的磁場有「改變」就算，誰在動不重要。' },
  },
  {
    id: 'doppler', lab: 'doppler', chapter: '4-5 都卜勒效應', title: '救護車的歌', question: '救護車開過去之後，聲音怎麼變低了？', goal: '用波長的變化，說明聽到的音調為什麼會變。', origin: 'node-N15',
    predict: { story: '救護車從你面前開過去，警報聲突然變低。', q: '為什麼會變低？', setup: {}, opts: ['警報器自己換了聲音', '警報器沒變，是傳到耳朵的波變了', '因為離得比較遠，聲音比較小'], truth: 1, reveal: '警報器一直發出同樣的聲音，是傳到你這裡的波被拉長了。' },
    tries: ['車子不動，看兩邊的圈圈', '讓車子向右開，比較左右兩邊', '打開聲音，換站到另一邊聽'],
    op: { text: '你站在右邊。讓你聽到的警報聲變「低」。', setup: { mode: 'wave', u: 0, ear: 'R' }, controls: ['u', 'sound'], test: l => l.p.ear === 'R' && l.p.u <= -.2, hint: '要變低，波就要被拉長。車子應該靠近你，還是離開你？', done: '車子往左開，離你越來越遠，波長變長，音調就變低。' },
    bank: [{ stem: '救護車鳴笛駛近時', back: 'why', hint: '圈圈被擠近時，波長變短，頻率呢？' }, { stem: '關於聲波的基本性質', back: 'speed', hint: '每個選項都有兩個重點，兩個都對才算對。' }, { stem: '天文觀測發現多數遙遠星系', back: 'red', hint: '譜線往波長長的那邊移，代表靠近還是遠離？', bonus: true }],
    vault: { spot: '通訊天線', text: '① 救護車朝你開來　② 救護車離你而去　③ 車子不動，你跑向它　④ 你和車子都不動　⑤ 你坐在救護車上。', ask: '有幾種情況，聽到的音調會變高？', ans: 2, preset: { mode: 'wave', u: .4, ear: 'R' }, back: '只看你和車子是不是「互相接近」。' },
  },
  {
    id: 'energy', lab: 'energy', chapter: '5-1・5-3 能量的形式與守恆', title: '滑板與能量', question: '比較重的人滑下來，會比較快嗎？', goal: '用能量守恆算出滑到底的速率。', origin: 'node-N09',
    predict: { story: '兩個人從一樣高的光滑坡道滑下來，一個輕、一個重。', q: '滑到最低點時，誰比較快？', setup: {}, opts: ['重的比較快', '輕的比較快', '一樣快'], truth: 2, reveal: '同樣的高度，滑到底的速率一樣，跟質量沒有關係。' },
    tries: ['出發高度調高，看底部的速率', '打開摩擦，看能量變成什麼', '換不同質量再滑一次'],
    op: { text: '光滑的軌道。調整出發高度，讓滑到最低點的速率剛好是 6 m/s。', setup: { mode: 'skate', h: 4, m: 2, fric: false, stop: 'low' }, controls: ['h'], test: l => Math.abs(Math.sqrt(20 * l.p.h) - 6) < .05, prog: l => `最低點速率 ${Math.sqrt(20 * l.p.h).toFixed(1)} m/s`, hint: '用 v² = 2gh：36 = 2 × 10 × h。', done: 'h = 36 ÷ 20 = 1.8 m。' },
    bank: [{ stem: '關於「功」的定義', back: 'perp', hint: '回想提著箱子水平走路。' }, { stem: '下列哪一種情境中，物體的「力學能', back: 'heat', hint: '找出沒有摩擦、沒有阻力、也沒有引擎在推的那一個。' }, { stem: '木箱沿「粗糙」斜面等速下滑', back: 'heat', hint: '等速代表動能沒有變。那減少的位能去哪了？', bonus: true }],
    vault: { spot: '燃料槽', text: '從 0.8 m 高的光滑坡道由靜止滑下，g = 10 m/s²。', ask: '滑到最低點的速率是幾 m/s？', ans: 4, preset: { mode: 'skate', h: 2, m: 2, stop: 'low' }, back: 'v² = 2 × 10 × 0.8 = 16。' },
  },
  {
    id: 'photo', lab: 'photo', chapter: '6-1 光電效應', title: '把電子打出來', question: '光夠亮，就一定打得出電子嗎？', goal: '說明光的顏色和亮度，各自決定了什麼。', origin: 'node-N23',
    predict: { story: '用紅光照一塊金屬板，沒有電子跑出來。', q: '怎麼做才能讓電子跑出來？', setup: {}, opts: ['把紅光開到最亮', '照久一點，讓能量累積', '再亮、再久都沒用，要換顏色'], truth: 2, reveal: '紅光再亮、照再久都沒用，換成頻率比較高的光就可以。' },
    tries: ['紅光開到最強', '慢慢換顏色，找到剛好有電子的地方', '同一種光，換三種金屬'],
    op: { text: '金屬乙的電子脫離需要 3 eV。讓電子的最大動能是 1.5 eV，而且每秒跑出 8 個。', setup: { W: 'b', E: 2, I: 1 }, controls: ['E', 'I'], test: l => l.p.W === 'b' && Math.abs(l.Ek() - 1.5) < .01 && l.p.I === 8, prog: l => l.can() ? `最大動能 ${l.Ek().toFixed(1)} eV，每秒 ${l.p.I} 個` : '還沒有電子跑出來', hint: '光子能量 = 脫離需要的 + 剩下的動能。個數由光的強度決定。', done: '3 + 1.5 = 4.5 eV 決定動能，強度 8 決定個數，兩件事分開管。' },
    bank: [{ stem: '愛因斯坦光電效應方程', back: 'W', hint: '光子的能量先付了一筆錢，剩下的才變成動能。' }, { stem: '光電效應實驗中，增強入射光的「強度」', back: 'int', hint: '強度變大，是光子變多，還是每顆光子的能量變大？' }, { stem: '關於光電效應實驗及其意義', back: 'why', hint: '先看頻率夠不夠，再看強度。', bonus: true }],
    vault: { spot: '太陽能板', text: '每顆光子的能量是 10 eV，照在功函數 3 eV 的金屬上。', ask: '跑出來的電子，最大動能是幾 eV？', ans: 7, preset: { W: 'b', E: 5, I: 3 }, back: '光子的能量減掉脫離需要的能量。' },
  },
];
