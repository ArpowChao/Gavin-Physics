/*
 * course.js：晶片邏輯實驗室的設定。框架（js/framework）取自 Gavin-Physics 的 wave-lab，本科內容在 js/ 其他檔案。
 */
(function () {
  const web = /github\.io$/.test(location.hostname);      // 放在網站上時，舊版檔案不在旁邊，改連到其他實驗室
  WL.COURSE = {
    name: '晶片邏輯實驗室', dir: 'chip-lab', store: 'gp_chiplab_v1',
    h1: '動手修，搞懂晶片怎麼想', chapters: ['0 和 1 的世界', '會做決定的邏輯閘', '打開晶片看一看', '讓晶片學會加法'],
    lead: '昨晚一道雷，把全鎮的晶片都燒壞了。跟著水宮鳥一站一站修，最後把整座鎮點亮。',
    heroTip: '撥開關，叫水宮鳥飛過來！', heroAlt: '兩條電線和四個開關。每個開關會叫來固定數量的水宮鳥，分別是 8、4、2、1 隻',
    textbook: () => web ? 'core-lab/' : 'digital_logic_lab_v2.html', textLabel: web ? '去高一物理實驗室' : '看前一版教材',
    vault: { title: '點亮晶片鎮', story: '六棟房子的晶片都修好了，只差總電源的密碼。每棟房子藏著一位數字。', banner: '六棟房子各藏一位數字。每一位都要用一關學到的規律，六位都對，全鎮就亮起來。', enter: '前往總電源', back: '回到鎮上', open: '送電', done: '全鎮都亮了！' },
    linkHead: web ? ['還想繼續玩', '水宮鳥還有其他實驗室。'] : ['原本的檔案都還在', '這裡是新版，之前的檔案完全沒有更動，可以打開來比較。'],
    links: web ? [['core-lab/', '高一物理實驗室', '24 個實驗台，照課本六章排列'], ['wave-lab/', '波光實驗室', '選修波動、聲音與光'], ['', 'Gavin Physics 首頁', '其他教材與線上練習']] : [['digital_logic_lab.html', '最早的版本', '矽蛋變天鵝，完整五站'], ['digital_logic_lab_v2.html', '停電小鎮版', '有故事和真實物件的前一版'], ['adder_simulator.html', '4-bit 加法器', '單獨的加法器模擬']],
  };
  /** 小測驗和例題直接寫在 lessons.js、teach.js 裡，不接線上題庫 */
  WL.questionsOf = L => L.quiz.map((q, no) => ({ no, back: q.back, key: L.id + '.' + no, hint: q.hint, bonus: q.bonus, record: false, q: { q: q.q, type: 'single', exp: q.exp, opts: q.opts.map((o, i) => ({ t: `(${'ABCD'[i]}) ${o[0]}`, c: i === q.ans ? 1 : 0, why: o[1] || '' })) } }));
  WL.exampleOf = E => E;
  /** 畫布實驗台共用的外殼 */
  WL.lab = o => Object.assign({ see: null, on(k) { return !this.see || this.see.includes(k); }, onParam() {}, update() {}, readouts: () => [] }, o);
  /** 邏輯閘 */
  WL.G = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, NAND: (a, b) => (a & b) ^ 1, NOR: (a, b) => (a | b) ^ 1, XNOR: (a, b) => (a ^ b) ^ 1, NOT: a => a ^ 1, WIRE: a => a };
})();
