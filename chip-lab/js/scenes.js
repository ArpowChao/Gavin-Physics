/*
 * scenes.js：五個真實物件（公車、微波爐、冰箱、樓梯、汽車）、機殼裡的電路圖，以及收銀機的加法器。
 * 場景的外觀只靠 class 切換（a0/a1、b0/b1 是兩個訊號，o0/o1 是輸出，bad 是出錯）；電線從真的開關走到真的燈。
 * 電晶體用課堂的 NPN 畫法。
 */
(function () {
    const bird = (m, x, y, s) => WL.bird(m, `x="${x - s / 2}" y="${y - s * .935}" width="${s}" height="${s}"`);   // (x, y) 是腳底中央
    const mood = (x, y, s) => `<g class="vok">${bird('happy', x, y, s)}</g><g class="vbad">${bird('oops', x, y, s)}</g>`;
    const CC = { a:'#fbbf24', b:'#38bdf8', c:'#f472b6', o:'#34d399', off:'#3d556e', ink:'#e6f1f8', body:'#0b1c2c' };
    const cw = (d, on, col = CC.o) => `<path d="${d}" fill="none" stroke="${on?col:CC.off}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>${on?`<path class="cflow" d="${d}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>`:''}`;
    const cdot = (x, y, on, col = CC.o) => `<circle cx="${x}" cy="${y}" r="5" fill="${on?col:CC.off}"/>`;
    const ctext = (x, y, t, s = 14, col = CC.ink, an = 'middle') => `<text x="${x}" y="${y}" text-anchor="${an}" font-size="${s}" font-weight="900" fill="${col}">${t}</text>`;
    const cgnd = (x, y) => `<path d="M${x-12},${y} h24 M${x-7},${y+5} h14 M${x-3},${y+10} h6" stroke="#94a3b8" stroke-width="2.5"/>`;
    const c5v = (x, y) => ctext(x, y, '+5V', 13, '#fca5a5');
    const cres = (x, y1, y2) => `<path d="M${x},${y1} l6,${(y2-y1)/6} l-12,${(y2-y1)/6} l12,${(y2-y1)/6} l-12,${(y2-y1)/6} l12,${(y2-y1)/6} L${x},${y2}" fill="none" stroke="#d8b98a" stroke-width="3" stroke-linejoin="round"/>`;
    const cresH = (x, y) => `<rect x="${x}" y="${y-6}" width="26" height="12" rx="3" fill="#d8b98a" stroke="#0a1828" stroke-width="1.5"/>`;
    const clamp5 = (x, y, on, t, side = 'r') => `<circle cx="${x}" cy="${y}" r="22" fill="#ffe066" opacity="${on?.35:0}"/><circle cx="${x}" cy="${y}" r="13" fill="${on?'#ffd43b':'#152a3d'}" stroke="${on?'#fff3bf':'#7b8fa3'}" stroke-width="3"/>${side==='r'?ctext(x+20,y+5,t,14,on?'#ffe066':'#a9bccb','start'):ctext(x,y+36,t,14,on?'#ffe066':'#a9bccb')}`;
    const cin = (y, t, v, col, click) => `<g ${click?`onclick="${click}" style="cursor:pointer" tabindex="0" role="button" aria-label="切換 ${t}"`:''}><rect x="4" y="${y-22}" width="80" height="44" rx="9" fill="${v?col:'#16314a'}" stroke="${col}" stroke-width="2.5"/>${ctext(44,y-3,t,14,v?'#1c1000':CC.ink)}${ctext(44,y+15,v,16,v?'#1c1000':CC.ink)}</g>`;
    const gateSym = (k, x, y, on, s = 1) => {
      const st = `fill="${on?'#0f4a38':CC.body}" stroke="${on?CC.o:'#a9bccb'}" stroke-width="3" stroke-linejoin="round"`, fam = k === 'NAND' ? 'AND' : (k === 'XNOR' ? 'XOR' : k);
      let p;
      if (fam === 'NOT') p = `<path d="M-28,-26 L22,0 L-28,26Z" ${st}/><circle cx="29" r="7" ${st}/>`;
      else if (fam === 'AND') p = `<path d="M-38,-32 H0 A32,32 0 0 1 0,32 H-38Z" ${st}/>`;
      else p = `<path d="M-40,-32 Q-22,0 -40,32 Q14,32 38,0 Q14,-32 -40,-32Z" ${st}/>${fam==='XOR'?`<path d="M-50,-32 Q-32,0 -50,32" fill="none" stroke="${on?CC.o:'#a9bccb'}" stroke-width="3"/>`:''}`;
      if (k === 'XNOR' || k === 'NAND') p += `<circle cx="${fam==='AND'?39:45}" r="7" ${st}/>`;
      return `<g transform="translate(${x},${y}) scale(${s})">${p}${ctext(fam==='NOT'?-10:-3, 5, k, fam==='NOT'?12:15)}</g>`;
    };
    // NPN：左邊 B、上面 C、下面 E。C/E 的垂直線在 x+8
    const npn = (x, y, on, tag = true) => { const c = on ? CC.o : '#8497a8'; return `<circle cx="${x}" cy="${y}" r="19" fill="${on?'#0f4a38':CC.body}" stroke="${c}" stroke-width="2.5"/>
      <path d="M${x-19},${y} H${x-6} M${x-6},${y-11} V${y+11} M${x-6},${y-4} L${x+8},${y-13} V${y-19} M${x-6},${y+4} L${x+8},${y+13} V${y+19}" fill="none" stroke="${c}" stroke-width="3"/><path d="M${x+8},${y+14} l-8,-1 l4,-6z" fill="${c}"/>
      ${tag ? ctext(x+25, y+5, on?'通':'斷', 14, on?'#6ee7b7':'#a9bccb', 'start') : ''}`; };
    // 一顆 NAND 的內部：上拉電阻 + 兩顆串聯 NPN。腳位：in1 y+34、in2 y+56、out y+20
    const nandCell = (x, y, p, q, one = false) => {
      const o = (p & q) ^ 1, X = x + 47;
      const t = (cy, on) => `<path d="M${x},${cy} H${X-12}" stroke="${on?CC.o:'#64788b'}" stroke-width="2.5"/><circle cx="${X-3}" cy="${cy}" r="10" fill="${on?CC.o:'#1a3044'}" stroke="${on?'#a7f3d0':'#8497a8'}" stroke-width="2"/><path d="M${X-7},${cy-6} v12 M${X-7},${cy-2} l7,-5 M${X-7},${cy+2} l7,5" stroke="${on?'#052e20':'#8497a8'}" stroke-width="2" fill="none"/>`;
      return `<g><rect x="${x}" y="${y}" width="78" height="76" rx="8" fill="${CC.body}" stroke="${o?CC.o:'#5f7589'}" stroke-width="2.5"/>
        <path d="M${X},${y+4} V${y+20} H${x+78}" fill="none" stroke="${o?CC.o:'#64788b'}" stroke-width="2.5"/><rect x="${X-4}" y="${y+5}" width="8" height="11" fill="#d8b98a"/>
        <path d="M${X},${y+20} V${y+66}" stroke="${o?'#64788b':CC.o}" stroke-width="2.5"/><path d="M${X-8},${y+67} h16 M${X-4},${y+71} h8" stroke="#94a3b8" stroke-width="2"/>
        ${one ? t(y+45, p) : t(y+34, p) + t(y+56, q)}${ctext(x+5, y+16, one?'NOT':'NAND', 11, '#b7cbdb', 'start')}</g>`;
    };
    const person = (x, y, skin, hair, shirt, extra='') => `<g transform="translate(${x},${y})">
      <path d="M-26,78 V44 Q-26,24 0,24 Q26,24 26,44 V78 Z" fill="${shirt}"/>
      <circle r="21" fill="${skin}"/>${hair}
      <circle cx="-6" cy="1" r="2.4" fill="#2b2320"/><circle cx="8" cy="1" r="2.4" fill="#2b2320"/>${extra}</g>`;
    const cityStrip = () => {
      let s = '';
      for (let k = 0; k < 3; k++) [[0,70,60],[66,100,46],[118,55,70],[196,120,40],[242,80,64],[312,105,44],[360,62,36]].forEach(([x,h,w], i) => {
        const X = x + k*400;
        s += `<rect x="${X}" y="${200-h}" width="${w}" height="${h+30}" fill="${i%2?'#16294a':'#1d3459'}"/>`;
        for (let j = 0; j < 3; j++) s += `<rect x="${X+8+(j%2)*16}" y="${210-h+j*18}" width="7" height="8" fill="#e9c46a" opacity="${(i+j)%3?.75:.2}"/>`;
      });
      return s;
    };

    const screws = (x, y, w, h) => [[x+9,y+9],[x+w-9,y+9],[x+9,y+h-9],[x+w-9,y+h-9]].map(([a,b]) => `<circle cx="${a}" cy="${b}" r="3.5" fill="#8d9ba6"/>`).join('');
    // 打開的機殼：電路就裝在物件裡
    const bay = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#0b1928" stroke="#aeb9c2" stroke-width="5"/>${screws(x, y, w, h)}`;

    const SCENES = {
      bus: () => `<rect width="800" height="500" fill="#0b1a33"/><g transform="translate(0,110)"><g class="city">${cityStrip()}</g></g>
        <rect y="430" width="800" height="70" fill="#2a3340"/><path d="M0,474 H800" stroke="#e5e7eb" stroke-width="4" stroke-dasharray="40 34" class="city" opacity=".7"/>
        <g class="bob"><rect x="34" y="46" width="724" height="388" rx="30" fill="#e07a3f"/><rect x="34" y="256" width="724" height="178" rx="14" fill="#c4632f"/>
          <rect x="54" y="66" width="684" height="184" rx="16" fill="#f3e6cb"/>
          <clipPath id="busWin"><rect x="74" y="104" width="126" height="80" rx="9"/><rect x="262" y="104" width="60" height="80" rx="9"/><rect x="388" y="104" width="34" height="80" rx="9"/><rect x="654" y="92" width="74" height="108" rx="9"/></clipPath>
          <g clip-path="url(#busWin)"><rect x="54" y="66" width="690" height="150" fill="#10213f"/><g class="city">${cityStrip()}</g></g>
          <path d="M54,84 H738" stroke="#9aa4ad" stroke-width="4"/><rect x="54" y="244" width="684" height="12" fill="#8c8375"/>
          ${[132,336].map(x=>`<path d="M${x-44},176 q-6,0 -4,10 l8,58 h78 v-20 h-56 l-10,-40 q-2,-8 -8,-8z" fill="#2f6f8f"/>`).join('')}
          ${person(150,154,'#f1c9a5','<path d="M-22,-2 Q-24,-26 0,-26 Q24,-26 22,-2 Q12,-14 0,-14 Q-12,-14 -22,-2Z" fill="#d8d8dc"/><circle cy="-28" r="9" fill="#d8d8dc"/>','#8b5fa8','<path d="M-12,1 h10 M3,1 h10" stroke="#5b4a42" stroke-width="1.4"/><path class="vno" d="M-4,11 q5,-4 10,0" stroke="#7a3b2e" stroke-width="2.2" fill="none"/><path class="vo" d="M-5,9 q6,6 12,0" stroke="#7a3b2e" stroke-width="2.2" fill="none"/>')}
          ${person(354,154,'#e8b48c','<path d="M-22,0 Q-26,-25 2,-25 Q26,-24 21,-4 L10,-13 L-2,-9 L-12,-14Z" fill="#26201d"/>','#2f7d5b','<path d="M-4,10 h9" stroke="#7a3b2e" stroke-width="2.2"/><path d="M-22,34 v40 M22,34 v40" stroke="#d9a441" stroke-width="5"/>')}
          ${[['a',236],['b',440]].map(([k,x])=>`<path d="M${x},86 V244" stroke="#d6a419" stroke-width="9"/>
            <g data-k="${k}" tabindex="0" role="button" aria-label="按下車鈴"><circle class="hint" cx="${x}" cy="150" r="30"/><rect x="${x-30}" y="122" width="60" height="66" rx="12" fill="#fff" stroke="#374151" stroke-width="3"/>
            <circle cx="${x}" cy="150" r="19" fill="#8f2018"/><circle cx="${x}" cy="147" r="17" fill="#d8392b"/><circle class="v${k}" cx="${x}" cy="150" r="17" fill="#ffcf5c" stroke="#fff6d6" stroke-width="4"/>
            <text x="${x}" y="182" text-anchor="middle" font-size="13" font-weight="900" fill="#374151">下車鈴</text></g>`).join('')}
          ${mood(590,246,104)}
          <path d="M676,244 L662,206" stroke="#374151" stroke-width="6"/><ellipse cx="660" cy="202" rx="8" ry="23" fill="none" stroke="#374151" stroke-width="6" transform="rotate(-18 660 202)"/>
          <rect x="522" y="70" width="112" height="40" rx="8" fill="#1d2329" stroke="#0b0e11" stroke-width="3"/><text x="578" y="98" text-anchor="middle" font-size="22" font-weight="900" fill="#6b3a35">下車</text>
          <g class="vo"><rect x="522" y="70" width="112" height="40" rx="8" fill="#e4281a"/><text x="578" y="98" text-anchor="middle" font-size="22" font-weight="900" fill="#fff">下車</text></g>
          <g class="vbad" transform="translate(-104,-12)"><path d="M168,104 h56 v26 h-38 l-10,10 v-10 h-8z" fill="#fff"/><text x="196" y="123" text-anchor="middle" font-size="15" font-weight="900" fill="#c81e1e">過站了</text></g>
          ${bay(182, 264, 474, 160)}<g class="inner"></g>
          ${[112,716].map(x=>`<circle cx="${x}" cy="434" r="38" fill="#15191e"/><g class="rim"><circle cx="${x}" cy="434" r="22" fill="#c3cad1"/><path d="M${x},413 V455 M${x-21},434 H${x+21}" stroke="#59636e" stroke-width="5"/></g>`).join('')}
        </g>
        <g class="vo"><path d="M780,130 V452" stroke="#cbd5e1" stroke-width="6"/><circle cx="774" cy="120" r="24" fill="#1d6fb8" stroke="#fff" stroke-width="4"/><text x="774" y="126" text-anchor="middle" font-size="16" font-weight="900" fill="#fff">站</text></g>`,

      micro: () => `<rect width="800" height="500" fill="#35606b"/><path d="M0,0 H800 V60 H0Z" fill="#2a4d57"/>
        <rect y="446" width="800" height="54" fill="#8a5a3b"/><rect y="446" width="800" height="12" fill="#b57b52"/>
        <rect x="180" y="42" width="530" height="400" rx="18" fill="#d9dfe3"/><rect x="200" y="440" width="50" height="10" fill="#4b5563"/><rect x="640" y="440" width="50" height="10" fill="#4b5563"/>
        <rect x="200" y="62" width="300" height="186" rx="8" fill="#191d21"/><rect class="vo" x="200" y="62" width="300" height="186" rx="8" fill="#f6b73c"/>
        <path d="M200,62 L232,86 V216 L200,248Z M500,62 L468,86 V216 L500,248Z" fill="#000" opacity=".22"/><ellipse cx="350" cy="222" rx="112" ry="16" fill="#8fa6b2" opacity=".85"/>
        <g transform="translate(0,-42)"><g class="plate"><path d="M280,258 l8,-44 h124 l8,44z" fill="#7a2d1d"/><path d="M288,214 h124 l-6,-10 h-112z" fill="#a84029"/><path d="M296,206 h48 v-9 q-24,-12 -48,0z" fill="#fff"/><circle cx="366" cy="201" r="11" fill="#e8a13a"/><path d="M382,206 q12,-20 24,0z" fill="#4f9d5d"/><circle cx="320" cy="199" r="4" fill="#c2272d"/></g>
        ${[310,350,392].map((x,i)=>`<g class="vo"><path class="steam" style="animation-delay:${i*.45}s" d="M${x},186 q-9,-10 0,-20 q9,-10 0,-20" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>`).join('')}</g>
        <g class="door" data-k="a" tabindex="0" role="button" aria-label="開關微波爐的門"><rect x="196" y="56" width="308" height="198" rx="10" fill="#e8edf0" fill-opacity=".12" stroke="#c3cbd1" stroke-width="20"/>
          <path d="M216,76 L330,76 L250,236 L216,236Z" fill="#fff" opacity=".1"/><rect x="478" y="104" width="16" height="100" rx="8" fill="#57626b"/><circle class="hint" cx="486" cy="154" r="34"/></g>
        <rect x="580" y="62" width="112" height="46" rx="6" fill="#10261c"/><text x="636" y="94" text-anchor="middle" font-family="JetBrains Mono" font-size="25" font-weight="900" fill="#3f7a5d" class="vno">1:00</text><text x="636" y="94" text-anchor="middle" font-family="JetBrains Mono" font-size="25" font-weight="900" fill="#6ef0a5" class="vo">0:59</text>
        ${[0,1,2,3,4,5].map(i=>`<rect x="${580+(i%3)*39}" y="${120+(i>2?28:0)}" width="33" height="21" rx="4" fill="#b5bec5"/>`).join('')}
        <g data-k="b" tabindex="0" role="button" aria-label="按啟動"><rect class="hint" x="576" y="178" width="120" height="60" rx="14"/><rect x="582" y="184" width="108" height="50" rx="12" fill="#2f855a"/><rect class="vb" x="582" y="184" width="108" height="50" rx="12" fill="#a7f3c4" stroke="#fff" stroke-width="4"/><text x="636" y="217" text-anchor="middle" font-size="21" font-weight="900" fill="#06281a">啟動</text></g>
        ${bay(196, 264, 498, 164)}<rect x="524" y="124" width="42" height="66" rx="6" fill="#6b7883" stroke="#414c55" stroke-width="3"/><rect class="vo" x="524" y="124" width="42" height="66" rx="6" fill="#ff7a2f" stroke="#ffe0b8" stroke-width="3"/><path d="M532,136 h26 M532,148 h26 M532,160 h26 M532,172 h26" stroke="#fff" stroke-width="3" opacity=".7"/>
        <g class="inner"></g>
        <g class="leak">${[0,1,2].map(i=>`<path class="wave" style="animation-delay:${i*.3}s" d="M${96-i*2},${96+i*40} q14,-13 28,0 t28,0 t28,0" fill="none" stroke="#ff5a3c" stroke-width="7" stroke-linecap="round"/>`).join('')}</g>
        ${mood(92,452,112)}<g class="vbad"><path d="M40,326 h92 v34 h-40 l-8,12 v-12 h-44z" fill="#fff"/><text x="86" y="349" text-anchor="middle" font-size="20" font-weight="900" fill="#c81e1e">危險！</text></g>`,

      fridge: () => `<rect width="800" height="500" fill="#1b2b44"/><rect y="466" width="800" height="34" fill="#4b3a31"/><path d="M0,466 H800" stroke="#6d5546" stroke-width="5"/>
        <rect x="596" y="74" width="150" height="116" rx="6" fill="#0c1830" stroke="#5e6b80" stroke-width="7"/><path d="M671,74 V190 M596,132 H746" stroke="#5e6b80" stroke-width="5"/><circle cx="716" cy="104" r="13" fill="#f4e9c1"/>
        <path class="vo" d="M286,34 L284,328 L40,500 H780 L548,328 L546,34Z" fill="#ffe9a8" opacity=".2"/>
        <rect x="262" y="18" width="310" height="452" rx="18" fill="#b9c5cd"/><rect x="304" y="36" width="226" height="284" rx="8" fill="#eef6fa"/>
        <circle cx="417" cy="50" r="10" fill="#8a949b"/><circle class="vo" cx="417" cy="50" r="24" fill="#ffe27a" opacity=".45"/><circle class="vo" cx="417" cy="50" r="12" fill="#ffe27a" stroke="#fff6cf" stroke-width="5"/>
        <g transform="translate(8,-4)">${[122,206].map(y=>`<path d="M296,${y} H522" stroke="#9fb4c0" stroke-width="6"/>`).join('')}<rect x="318" y="262" width="182" height="52" rx="7" fill="#cfe3ec" stroke="#9fb4c0" stroke-width="3"/>
        <path d="M326,119 V86 l10,-12 h18 l10,12 v33z" fill="#fff" stroke="#6b8aa0" stroke-width="2"/><rect x="326" y="92" width="38" height="16" fill="#3b82c4"/><path d="M382,119 v-30 q0,-8 6,-10 v-8 h12 v8 q6,2 6,10 v30z" fill="#7a3f1d"/><rect x="424" y="92" width="74" height="27" rx="4" fill="#e8a13a"/><path d="M430,98 h62" stroke="#fff" stroke-width="3"/>
        ${[330,356,382].map(x=>`<ellipse cx="${x}" cy="189" rx="11" ry="14" fill="#f3d9b8" stroke="#c9a57c"/>`).join('')}<path d="M416,203 q4,-44 40,-44 q36,0 40,44z" fill="#cf4f3c"/><circle cx="350" cy="288" r="17" fill="#d43c2c"/><circle cx="388" cy="290" r="16" fill="#e8892b"/><path d="M412,300 q26,-34 70,-22 q-20,30 -70,22z" fill="#5da14e"/></g>
        <rect class="vno" x="304" y="36" width="226" height="284" rx="8" fill="#0a1424" opacity=".86"/>
        <g class="door" data-k="a" tabindex="0" role="button" aria-label="開關冰箱門"><rect x="262" y="18" width="310" height="314" fill="#fff" fill-opacity="0"/><path fill-rule="evenodd" d="M280,18 H554 Q572,18 572,36 V322 Q572,332 560,332 H274 Q262,332 262,322 V36 Q262,18 280,18Z M417,96 a70,70 0 1 0 .1,0Z" fill="#dfe7ec" stroke="#8d9ba6" stroke-width="3"/>
          <rect x="500" y="110" width="14" height="124" rx="6" fill="#6b7883"/><circle cx="417" cy="166" r="70" fill="none" stroke="#38bdf8" stroke-width="7"/><text x="417" y="268" text-anchor="middle" font-size="18" font-weight="900" fill="#0369a1" class="va">透視鏡</text><circle class="hint" cx="507" cy="172" r="40"/></g>
        ${bay(276, 340, 282, 118)}<rect x="284" y="62" width="18" height="30" rx="4" fill="#4b5563" stroke="#fff" stroke-width="2"/><rect class="vna" x="300" y="68" width="12" height="16" rx="3" fill="#f59e0b"/>
        <g class="inner"></g>${mood(686,470,120)}`,

      stair: () => `<rect width="800" height="500" fill="#101c33"/><path d="M36,58 L415,2 L794,58Z" fill="#7a3e2b"/><rect x="60" y="56" width="710" height="384" fill="#e9d8b8"/>
        <path d="M414,186 H770 V202 H414Z" fill="#8a5a3b"/><rect x="60" y="430" width="710" height="16" fill="#8a5a3b"/><rect y="446" width="800" height="54" fill="#26402c"/>
        <path class="steps" d="M150,430 ${Array.from({length:9},(_,i)=>`V${Math.round(430-(i+1)*27.1)} H${150+(i+1)*30}`).join(' ')} V430Z" fill="#b57b52" stroke="#6f452b" stroke-width="3"/><path d="M154,350 L424,106" stroke="#6f452b" stroke-width="8" stroke-linecap="round"/>
        <rect x="520" y="86" width="84" height="60" rx="4" fill="#23395d" stroke="#fff" stroke-width="6"/><path d="M562,86 V146" stroke="#fff" stroke-width="4"/>
        <path d="M330,58 V88" stroke="#3b2a20" stroke-width="4"/><path d="M302,112 q28,-46 56,0z" fill="#2f6f5e"/><circle cx="330" cy="114" r="12" fill="#8d8674"/>
        <rect class="vno" x="60" y="56" width="710" height="384" fill="#07101f" opacity=".72"/>
        <g class="vo"><path d="M302,114 L60,440 H770 L358,114Z" fill="#fff3b8" opacity=".38"/><circle cx="330" cy="114" r="30" fill="#ffe066" opacity=".4"/><circle cx="330" cy="114" r="14" fill="#ffe066" stroke="#fffbe3" stroke-width="6"/></g>
        ${bay(438, 208, 324, 220)}
        ${[['a',100,320,'一樓','rockA',1],['b',700,112,'二樓','rockB',-1]].map(([k,x,y,t,r,d])=>`<g data-k="${k}" tabindex="0" role="button" aria-label="${t}開關"><rect class="hint" x="${x-34}" y="${y-41}" width="68" height="82" rx="12"/><rect x="${x-27}" y="${y-34}" width="54" height="68" rx="8" fill="#fff" stroke="#475569" stroke-width="3"/><rect x="${x-13}" y="${y-22}" width="26" height="44" rx="5" fill="#cbd5e1"/><rect class="${r}" x="${x-11}" y="${y+1}" width="22" height="18" rx="4" fill="#334155"/><text x="${x+(d>0?0:-34)}" y="${d>0?y-46:y+6}" text-anchor="${d>0?'middle':'end'}" font-size="18" font-weight="900" fill="#fff" stroke="#1f2937" stroke-width="4" paint-order="stroke">${t}</text></g>`).join('')}
        <g class="inner"></g><g class="walker" tabindex="0" role="button" aria-label="讓小鴨走樓梯"><rect x="-40" y="-10" width="84" height="86" fill="#fff" fill-opacity="0"/>${bird('happy',0,72,92)}</g>`,

      car: () => `<rect width="800" height="500" fill="#1a2740"/><rect y="424" width="800" height="76" fill="#2a3340"/><path d="M0,470 H800" stroke="#e5e7eb" stroke-width="4" stroke-dasharray="40 34" opacity=".5"/>
        <path d="M20,414 V262 Q22,236 60,230 L74,218 Q130,92 244,88 H384 Q466,92 506,184 H764 Q784,184 784,206 V414Z" fill="#2d7f86"/><rect x="770" y="230" width="18" height="40" rx="5" fill="#ffe9a8"/>
        <g transform="translate(-130,60)"><path d="M224,164 Q276,56 376,50 H506 Q586,56 632,164 V336 H224Z" fill="#efe6d4"/><path d="M224,164 Q276,56 376,50 H506 Q586,56 632,164Z" fill="#12233f"/><path d="M224,306 H632 V352 H224Z" fill="#4b5563"/>
        <g data-k="a" tabindex="0" role="button" aria-label="坐下或下車"><path d="M286,120 q-24,-4 -20,22 l22,128 q2,28 28,28 h122 q14,0 14,-16 v-14 q0,-14 -16,-14 h-84 l-32,-116 q-6,-18 -34,-18z" fill="#6b4a3a" stroke="#452e23" stroke-width="3"/>
          <g class="va">${mood(352,276,140)}</g>
          <g class="vna"><rect class="hint" x="308" y="170" width="124" height="50" rx="14"/><rect x="314" y="176" width="112" height="38" rx="10" fill="#fff"/><text x="370" y="201" text-anchor="middle" font-size="18" font-weight="900" fill="#334155">點我坐下</text></g></g>
        <path class="vb" d="M292,130 Q352,190 398,264" stroke="#111827" stroke-width="13" fill="none"/><path class="vnb" d="M292,130 Q286,190 288,250" stroke="#111827" stroke-width="13" fill="none"/>
        <g data-k="b" tabindex="0" role="button" aria-label="扣上或解開安全帶"><rect class="hint" x="368" y="242" width="68" height="62" rx="13"/><rect x="376" y="250" width="52" height="46" rx="9" fill="#374151" stroke="#fff" stroke-width="3"/><rect x="386" y="258" width="32" height="17" rx="4" fill="#dc2626"/><rect class="vb" x="386" y="258" width="32" height="17" rx="4" fill="#22c55e"/><text x="402" y="290" text-anchor="middle" font-size="13" font-weight="900" fill="#fff">安全帶</text></g>
        <circle cx="500" cy="206" r="36" fill="none" stroke="#1f2937" stroke-width="11" transform="skewY(-14) translate(0,124)"/><path d="M528,214 L580,238" stroke="#1f2937" stroke-width="13"/>
        <path d="M548,190 H632 V318 H566 Q548,262 548,190Z" fill="#374151"/><rect x="566" y="176" width="58" height="52" rx="8" fill="#0b0f14" stroke="#64748b" stroke-width="3"/>
        ${['#4a2320','#ff3b26'].map((c,i)=>`<g class="${i?'vo':''}"><g class="${i?'blink':''}" stroke="${c}" stroke-width="4" fill="none"><circle cx="595" cy="190" r="6" fill="${c}"/><path d="M584,222 q0,-22 11,-22 q11,0 11,22 M586,204 L606,220"/></g></g>`).join('')}</g>
        ${bay(508, 192, 268, 208)}<g class="inner"></g>
        <g class="vo"><path d="M520,100 h120 v44 h-94 l-24,26 v-26 h-2z" fill="#fff"/><text x="580" y="130" text-anchor="middle" font-size="21" font-weight="900" fill="#c81e1e">嗶嗶嗶！</text></g>
        ${[120,640].map(x=>`<circle cx="${x}" cy="418" r="42" fill="#14181d"/><circle cx="${x}" cy="418" r="23" fill="#c3cad1"/>`).join('')}`
    };

    /* 每個物件裡的走線：a/b = 感測器到機殼的路，out = 邏輯閘到真的燈，la = 電晶體到燈，v5 = 燈的另一頭接 +5V */
    const LAY = {
      bus:   { a:'M236,190', b:'M440,190', ta:[236,218], tb:[440,218], yu:312, yl:378, gx:530, cx:550, out:'H646 V90 H636', la:'V276 H500 V126 H546 V112', v5:'M634,300 V126 H610 V112', t5:[632,316], ra:300, rb:462, w:'下車燈' },
      micro: { a:'M513,84 V268 H226', b:'M636,238 V278 H258', ta:[513,104], tb:[636,254], yu:318, yl:382, gx:410, cx:430, out:'H546 V192', la:'V292 H536 V192', v5:'M600,310 V256 H556 V192', t5:[602,326], ra:290, rb:300, w:'加熱器' },
      car:   { a:'M330,362 V388 H534', b:'M272,358 V398 H522', ta:[330,374], tb:[272,372], yu:262, yl:357, gx:686, cx:694, out:'H756 V206 H500 V262 H496', la:'V206 H500 V262 H496', v5:'M452,289 V304', t5:[456,321], ra:555, rb:545, w:'警示' }
    };
    const vtag = (x, y, v, col) => `<circle cx="${x}" cy="${y}" r="13" fill="${v?col:'#16314a'}" stroke="${col}" stroke-width="3"/>${ctext(x, y+6, v, 17, v?'#1c1000':'#fff')}`;
    const burnt = (x, y) => `<rect x="${x-52}" y="${y-36}" width="104" height="72" rx="9" fill="#1f262d" stroke="#fca5a5" stroke-width="3" stroke-dasharray="8 6"/><path d="M${x-20},${y-24} l14,14 l-10,8 l18,16" stroke="#f97316" stroke-width="4" fill="none"/>${ctext(x, y+28, '晶片燒壞了', 15, '#fca5a5')}`;

    function townInner(t, circMode) {
      const { a, b, chip } = t, o = t.out(), tr = circMode === 'tr', A = CC.a, B = CC.b;
      if (t.id === 'fridge') {
        const up = 'H546 V28 H417 V36', end = vtag(293, 110, a, A) + `<circle cx="417" cy="48" r="12" fill="${o?'#ffe27a':'#5c6b77'}" stroke="#fff" stroke-width="3"/>`;
        if (!chip) return cw('M293,92 V400 H365', a, A) + burnt(417, 400) + cw(`M469,400 ${up}`, 0) + end;
        if (chip === 'WIRE') return cw(`M293,92 V400 ${up}`, a, A) + ctext(417, 388, '只有一條線', 17) + end;
        if (!tr) return cw('M293,92 V400 H390', a, A) + cw(`M462,400 ${up}`, o) + gateSym('NOT', 417, 400, o, 1.25) + end;
        return cw('M293,92 V416 H386', a, A) + cresH(322, 416) + ctext(382, 362, '+5V', 14, '#fca5a5') + cres(413, 352, 376) + cw('M413,376 V386', 1) + cw('M413,386 V397', a) + cw('M413,435 V442', a) + cgnd(413, 443)
          + cw(`M413,386 ${up}`, o) + cw('M429,50 H452 V58', o) + cgnd(452, 60) + cdot(413, 386, 1) + npn(405, 416, a) + end;
      }
      if (t.id === 'stair') {
        const pa = 'M100,356 V438 H450', pb = 'M700,148 V194 H460', up = 'H752 V66 H330 V84', end = vtag(100, 376, a, A) + vtag(700, 170, b, B), v5 = cw('M318,96 H286', o) + `<text x="262" y="102" text-anchor="middle" font-size="16" font-weight="900" fill="#fff" stroke="#7f1d1d" stroke-width="4" paint-order="stroke">+5V</text>`;
        if (!chip) return cw(`${pa} V338 H546`, a, A) + cw(`${pb} V298 H546`, b, B) + burnt(598, 318) + cw(`M650,318 ${up}`, 0) + end;
        if (!tr) return cw(`${pa} V340 H576`, a, A) + cw(`${pb} V296 H576`, b, B) + cw(`M${chip==='AND'?645:654},318 ${up}`, o) + gateSym(chip, 602, 318, o, 1.35) + end;
        if (chip === 'XOR') {
          const nd = (p, q) => (p & q) ^ 1, n1 = nd(a, b), n2 = nd(b, n1), n3 = nd(n1, a), n4 = nd(n2, n3);
          return cw(`${pa} V337 H470`, a, A) + cw('M450,400 H570', a, A) + cw(`${pb} V315 H470`, b, B) + cw('M460,248 H570', b, B) + cdot(450, 400, a, A) + cdot(460, 248, b, B)
            + cw('M548,301 H558 V270 H570', n1) + cw('M558,301 V378 H570', n1) + cdot(558, 301, n1) + cw('M648,234 H660 V315 H670', n2) + cw('M648,364 H660 V337 H670', n3) + cw(`M748,301 ${up}`, o)
            + nandCell(470, 281, b, a) + nandCell(570, 214, b, n1) + nandCell(570, 344, n1, a) + nandCell(670, 281, n2, n3) + end;
        }
        const n = chip === 'AND';
        return cw(`${pa} V366 H${n?583:623}`, a, A) + cresH(500, 366) + cw(`${pb} V276 H${n?583:543}`, b, B) + cresH(490, 276)
          + (n ? cw(`M610,257 V226 H752 V66 H338 V84`, o) + cw('M610,295 V347', o) + cw('M610,385 V396', o) + cgnd(610, 398) + npn(602, 276, b) + npn(602, 366, a)
               : cw('M610,240 V226 H752 V66 H338 V84', o) + cw('M610,240 H570 V257', b) + cw('M610,240 H650 V347', a) + cw('M570,295 V398 H610', b) + cw('M650,385 V398 H610', a) + cgnd(610, 400) + npn(562, 276, b) + npn(642, 366, a)) + v5 + end;
      }
      const L = LAY[t.id], ea = a ^ t.na, eb = b ^ t.nb, mid = (L.yu + L.yl) / 2, g1 = mid + 20, g0 = mid - 20, end = vtag(...L.ta, a, A) + vtag(...L.tb, b, B);
      if (!chip) return cw(`${L.a} V${g1} H${L.gx-52}`, a, A) + cw(`${L.b} V${g0} H${L.gx-52}`, b, B) + burnt(L.gx, mid) + cw(`M${L.gx+52},${mid} ${L.out}`, 0) + end;
      if (!tr) {
        const ln = (p, y, v, n, e, col) => n ? cw(`${p} V${y} H574`, v, col) + cw(`M612,${y} H${L.gx-24}`, e, col) + gateSym('NOT', 590, y, e, .62) : cw(`${p} V${y} H${L.gx-24}`, v, col);
        return ln(L.a, g1, a, t.na, ea, A) + ln(L.b, g0, b, t.nb, eb, B) + cw(`M${L.gx+(chip==='AND'?40:47)},${mid} ${L.out}`, o) + gateSym(chip, L.gx, mid, o, 1.25) + end;
      }
      const n = chip === 'AND', cx = L.cx, xb = n ? cx : cx - 40, xa = n ? cx : cx + 40, rail = L.yu - 28, gy = L.yl + 26;
      const st = (p, y, v, e, col, x2) => cw(`${p} V${y} H555`, v, col) + ctext(552, y-40, '+5V', 13, '#fca5a5') + cres(582, y-50, y-34) + cw(`M582,${y-34} V${y-28} H610 V${y} H${x2}`, e, col) + cw(`M582,${y-28} V${y-19}`, v) + cw(`M582,${y+19} V${y+24}`, v) + cgnd(582, y+25) + npn(574, y, v, false) + cdot(582, y-28, e, col);
      return (t.na ? st(L.a, L.yl, a, ea, A, xa-27) : cw(`${L.a} V${L.yl} H${xa-27}`, a, A) + cresH(L.ra, L.yl)) + (t.nb ? st(L.b, L.yu, b, eb, B, xb-27) : cw(`${L.b} V${L.yu} H${xb-27}`, b, B) + cresH(L.rb, L.yu))
        + (n ? cw(`M${cx},${L.yu-19} ${L.la}`, o) + cw(`M${cx},${L.yu+19} V${L.yl-19}`, o) + cw(`M${cx},${L.yl+19} V${gy}`, o)
             : cw(`M${cx},${rail} ${L.la}`, o) + cw(`M${cx},${rail} H${xb} V${L.yu-19}`, eb) + cw(`M${cx},${rail} H${xa} V${L.yl-19}`, ea) + cw(`M${xb},${L.yu+19} V${gy} H${cx}`, eb) + cw(`M${xa},${L.yl+19} V${gy} H${cx}`, ea))
        + cgnd(cx, gy+1) + npn(xb-8, L.yu, eb) + npn(xa-8, L.yl, ea) + cw(L.v5, o) + ctext(...L.t5, '+5V', 15, '#fca5a5') + end;
    }
    function townCap(t, circMode) {
      const { a, b, chip } = t, o = t.out(), nots = t.na || t.nb;
      if (!chip) return '線走到這裡就斷了，後面的東西收不到訊號。';
      if (chip === 'WIRE') return '線直接接到燈，門關上送 1，燈就亮。';
      const relay = t.id === 'micro' ? '（真的微波爐，這裡會先推動繼電器，再去開大電流。）' : '';
      if (circMode === 'gate') return chip === 'NOT' ? `線走進 NOT：${a} 進去，${o} 出來。` : `${nots ? '先用 NOT 對調，再進 ' : '兩條線一起走進 '}${chip}：${a^t.na} 和 ${b^t.nb} 進去，${o} 出來。`;
      if (chip === 'NOT') return a ? '電晶體打開，電抄近路流走了，燈就暗。' : '電晶體關著，電只能往燈那邊走，燈就亮。';
      if (chip === 'XOR') return '一個 XOR 打開來，是 4 組 NAND、共 8 顆電晶體。（B 腳的電阻省略沒畫）';
      return (chip === 'AND' ? '兩顆電晶體前後排隊：都打開，電才過得去。' : '兩顆電晶體左右並排：打開一顆，電就過得去。') + (nots ? '前面多的那顆負責 NOT。' : '') + relay;
    }

    const GOODS = [
      { n:'糖果', p:3, d:'<path d="M-30,-10 l14,10 l-14,10z M30,-10 l-14,10 l14,10z" fill="#f9a8d4"/><circle r="17" fill="#ec4899"/><path d="M-9,-8 q9,8 0,18" stroke="#fff" stroke-width="4" fill="none"/>' },
      { n:'餅乾', p:5, d:'<circle r="24" fill="#c98a4b" stroke="#9a6230" stroke-width="3"/><circle cx="-8" cy="-7" r="4" fill="#4a2c17"/><circle cx="8" cy="-3" r="4" fill="#4a2c17"/><circle cx="-3" cy="10" r="4" fill="#4a2c17"/>' },
      { n:'果汁', p:7, d:'<path d="M8,-28 l8,-10" stroke="#fff" stroke-width="4"/><rect x="-17" y="-26" width="34" height="52" rx="4" fill="#f59e0b"/><circle r="11" fill="#fde047" stroke="#fff" stroke-width="3"/>' },
      { n:'冰棒', p:9, d:'<rect x="-4" y="16" width="8" height="18" rx="3" fill="#e2b77d"/><rect x="-16" y="-30" width="32" height="50" rx="16" fill="#38bdf8"/><path d="M-6,-16 v24 M6,-16 v24" stroke="#bae6fd" stroke-width="4" stroke-linecap="round"/>' },
      { n:'茶葉蛋', p:13, d:'<ellipse rx="20" ry="26" fill="#a9713f"/><path d="M-12,-14 l9,8 l-4,9 l10,7 M8,-18 l-3,11 l9,6" stroke="#5e3a1c" stroke-width="2.5" fill="none"/>' },
      { n:'飯糰', p:15, d:'<path d="M0,-30 Q8,-30 14,-20 L30,14 Q34,26 20,26 H-20 Q-34,26 -30,14 L-14,-20 Q-8,-30 0,-30Z" fill="#fff" stroke="#cbd5e1" stroke-width="2"/><rect x="-13" y="2" width="26" height="24" fill="#1f3b2d"/>' }
    ];
    // 機殼裡打開的那一位（寬 470、高 380）。A、B 從上面進來，進位從右邊進、左邊出，總和往上送到螢幕的燈
    function faInside(f, circMode) {
      const { a, b, c, s1, g1, g2, s, co } = f, A = CC.a, B = CC.b, C = CC.c;
      if (circMode === 'gate') return cw('M24,0 V64 H112', a, A) + cw('M24,64 V259 H290', a, A) + cdot(24, 64, a, A) + cw('M46,0 V96 H112', b, B) + cw('M46,96 V291 H290', b, B) + cdot(46, 96, b, B)
        + cw('M176,80 H290', s1) + cw('M244,80 V174 H290', s1) + cdot(244, 80, s1) + cw('M470,355 H212 V112 H290', c, C) + cw('M212,206 H290', c, C) + cdot(212, 206, c, C)
        + cw('M356,96 H440 V0', s) + cw('M352,190 H366 V218 H384', g2) + cw('M352,275 H366 V246 H384', g1) + cw('M432,232 H452 V372 H12 V355 H0', co, C)
        + gateSym('XOR', 142, 80, s1, .95) + gateSym('XOR', 320, 96, s, .95) + gateSym('AND', 320, 190, g2, .95) + gateSym('AND', 320, 275, g1, .95) + gateSym('OR', 402, 232, co, .82);
      const nd = (p, q) => (p & q) ^ 1, n1 = nd(a,b), n2 = nd(a,n1), n3 = nd(n1,b), n4 = nd(n2,n3), n5 = nd(n4,c), n6 = nd(n4,n5), n7 = nd(n5,c), n8 = nd(n6,n7), n9 = nd(n5,n1);
      const cell = (x, y, p, q) => `<g transform="translate(${x},${y}) scale(.9)">${nandCell(0, 0, p, q)}</g>`;
      return cw('M24,0 V39 H160', a, A) + cw('M24,39 V77 H60', a, A) + cdot(24, 39, a, A) + cw('M46,0 V96 H60', b, B) + cw('M46,96 V134 H160', b, B) + cdot(46, 96, b, B)
        + cw('M130,64 H145 V58 H160', n1) + cw('M145,64 V115 H160', n1) + cw('M145,115 V158 H100 V350 H130', n1) + cdot(145, 64, n1) + cdot(145, 115, n1)
        + cw('M230,26 H245 V77 H260', n2) + cw('M230,102 H245 V96 H260', n3) + cw('M330,64 H346 V167 H114 V199 H230', n4) + cw('M114,199 V237 H130', n4) + cdot(114, 199, n4)
        + cw('M470,355 H222 V294 H230', c, C) + cw('M222,294 V282 H122 V256 H130', c, C) + cdot(222, 294, c, C)
        + cw('M200,224 H212 V218 H230', n5) + cw('M212,224 V275 H230', n5) + cw('M212,275 V290 H114 V331 H130', n5) + cdot(212, 224, n5) + cdot(212, 275, n5)
        + cw('M300,186 H315 V237 H330', n6) + cw('M300,262 H315 V256 H330', n7) + cw('M400,224 H440 V0', n8) + cw('M200,318 H210 V374 H12 V355 H0', n9, C)
        + cell(60,46,a,b) + cell(160,8,a,n1) + cell(160,84,n1,b) + cell(260,46,n2,n3) + cell(130,206,n4,c) + cell(230,168,n4,n5) + cell(230,244,n5,c) + cell(330,206,n6,n7) + cell(130,300,n5,n1)
        + ctext(393, 118, '第一個', 15, '#cbe2f0') + ctext(393, 137, 'XOR', 15, '#cbe2f0') + ctext(300, 332, '第二個 XOR 和進位', 15, '#cbe2f0', 'start');
    }


    WL.kit = { CC, cw, cdot, ctext, cgnd, c5v, cres, cresH, gateSym, npn, nandCell, vtag, bird, mood, person, bay };
    Object.assign(WL, { SCENES, townInner, townCap, GOODS, faInside });
})();
