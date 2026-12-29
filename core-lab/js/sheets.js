/*
 * sheets.js：各章「知識點」頁最上面的總整理表（網址 #know-章號）。沒有總整理的章，只列各關知識點。
 */
WL.COURSE.sheets = {
  1: {
    title: '單位總整理', intro: '基本單位像七塊積木，前綴詞在前面加上倍數，導出單位用積木組出來。',
    html: `
    <section class="sh a"><h2><i>1</i>基本單位<small>只有七個，不能再拆</small></h2>
      <table><thead><tr><th>物理量</th><th>單位</th><th>讀法</th></tr></thead><tbody>
      ${[['長度', 'm', '公尺'], ['質量', 'kg', '公斤'], ['時間', 's', '秒'], ['電流', 'A', '安培'], ['溫度', 'K', '克耳文'], ['物質量', 'mol', '莫耳'], ['光強度', 'cd', '燭光']].map(r => `<tr><td>${r[0]}</td><td><b>${r[1]}</b></td><td>${r[2]}</td></tr>`).join('')}</tbody></table>
      <p class="tip2">公斤 kg 雖然有 k，它本身就是基本單位。</p></section>
    <section class="sh b"><h2><i>2</i>前綴詞<small>換成 10 的次方</small></h2>
      <table><thead><tr><th>符號</th><th>讀法</th><th>倍數</th><th>例子</th></tr></thead><tbody>
      ${[['G', '吉', 9, 'GHz'], ['M', '百萬', 6, 'MHz'], ['k', '千', 3, 'km'], ['c', '厘', -2, 'cm'], ['m', '毫', -3, 'mm'], ['μ', '微', -6, 'μm'], ['n', '奈', -9, 'nm']].map(r => `<tr class="${r[0] === 'c' ? 'odd' : ''}"><td><b>${r[0]}</b></td><td>${r[1]}</td><td>10<sup>${String(r[2]).replace('-', '−')}</sup></td><td>${r[3]}</td></tr>`).join('')}</tbody></table>
      <p class="tip2">除了厘（c），每一階都差 1000 倍。</p></section>
    <section class="sh c"><h2><i>3</i>導出單位<small>照公式組出來</small></h2>
      <table><thead><tr><th>物理量</th><th>怎麼來</th><th>單位</th><th>拆成基本單位</th></tr></thead><tbody>
      ${[['速度', '位移 ÷ 時間', 'm/s', 'm/s'], ['加速度', '速度變化 ÷ 時間', 'm/s²', 'm/s²'], ['力', '質量 × 加速度', 'N 牛頓', 'kg·m/s²'], ['功、能量', '力 × 距離', 'J 焦耳', 'kg·m²/s²'], ['功率', '功 ÷ 時間', 'W 瓦特', 'kg·m²/s³'], ['頻率', '1 ÷ 週期', 'Hz 赫', '1/s'], ['電量', '電流 × 時間', 'C 庫侖', 'A·s'], ['電壓', '能量 ÷ 電量', 'V 伏特', 'kg·m²/(A·s³)']].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td><b>${r[2]}</b></td><td>${r[3]}</td></tr>`).join('')}</tbody></table>
      <p class="tip2">庫侖（C）不是基本單位，安培（A）才是。這是大考最愛設的陷阱。</p></section>
    <section class="sh d"><h2><i>4</i>換算三步驟<small>以 500 nm 為例</small></h2>
      <ol><li><span>看前綴詞</span><b>n = 10<sup>−9</sup></b></li><li><span>換成 10 的次方</span><b>500 nm = 500 × 10<sup>−9</sup> m</b></li><li><span>前面留一位數</span><b>5 × 10<sup>−7</sup> m</b></li></ol></section>`,
  },
};
