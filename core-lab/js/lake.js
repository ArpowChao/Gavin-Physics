/*
 * lake.js：首頁的山中湖。滿版地圖，水宮鳥可以走到（或游到）任何地方；二十四個地點是二十四關，之間的小路是概念連線。
 * 點地點：水宮鳥走過去，打開說明卡，並亮起「先會這些」和「接著學」的路。點空地：走到那裡。方向鍵也能走。
 * 拖曳移動地圖、滾輪或兩指縮放。資料在 links.js。
 */
(function () {
  const { $, $$, esc, tex, icon, store } = WL, D = WL.LAKE, NS = 'http://www.w3.org/2000/svg', COL = ['#C98A1B', '#7A5BD6', '#2E9E5B', '#2F6FE0', '#E0643A', '#4133C4'];
  const f1 = v => v.toFixed(1), lerp = (a, b, t) => a + (b - a) * t;

  // ---------- 景色 ----------
  const LAKE = 'M520 330C560 214 700 196 830 206C985 188 1110 214 1150 312C1192 420 1120 520 1010 556C900 592 760 574 660 540C560 508 486 432 520 330z';
  const FUJI = 'M392 214C560 190 676 120 768 30Q786 12 804 14L826 20L852 12L878 20L902 13Q920 12 938 30C1030 120 1150 190 1330 214z';
  const at = (x, y, s, b) => `<g transform="translate(${x} ${y}) scale(${s})">${b}</g>`, shade = (rx, o) => `<ellipse cx="6" cy="2" rx="${rx}" ry="${rx * .28}" fill="#1F4A55" opacity="${o || .16}"/>`;
  const PINE = [['#3E9A7C', '#2F7F68'], ['#58B08A', '#44987A'], ['#2F8572', '#246D5E']];
  const pine = (x, y, s, i) => { const [a, b] = PINE[(i || 0) % 3]; return at(x, y, s, shade(19) + `<path d="M-3 -10h6v12h-6z" fill="#7D5A47"/>${[[0, 21], [-17, 17], [-33, 12.500]].map(([dy, w]) => `<path d="M0 ${dy - 31}Q${w * .5} ${dy - 16} ${w} ${dy - 9}Q${w * .5} ${dy - 4} 0 ${dy - 6}T-${w} ${dy - 9}Q-${w * .5} ${dy - 16} 0 ${dy - 31}z" fill="${b}"/><path d="M0 ${dy - 31}Q-${w * .5} ${dy - 16} -${w} ${dy - 9}Q-${w * .5} ${dy - 5} -1 ${dy - 6}z" fill="${a}"/>`).join('')}`); };
  /** 圓樹：綠葉或櫻花 */
  const tree = (x, y, s, pink) => { const [a, b, c] = pink ? ['#F6A6C4', '#FBC3D8', '#FFE1EC'] : ['#58B27C', '#7CC98F', '#A8DFA9']; return at(x, y, s, shade(24) + `<path d="M-6 2Q-3 -8 -4 -28H5Q3 -8 7 2Q0 5 -6 2z" fill="#7D5A47"/><path d="M1 -14L10 -26" stroke="#7D5A47" stroke-width="4" stroke-linecap="round"/><path d="M-30 -30a15 15 0 0 1 8 -24a19 19 0 0 1 34 -8a17 17 0 0 1 20 23a14 14 0 0 1 -8 21a40 20 0 0 1 -46 0a13 13 0 0 1 -8 -12z" fill="${a}"/><path d="M-26 -36a13 13 0 0 1 9 -18a17 17 0 0 1 29 -6a14 14 0 0 1 13 20q-26 14 -51 4z" fill="${b}"/>${[[-13, -48, 4.500], [2, -56, 5.500], [14, -46, 4], [-3, -42, 3], [-19, -38, 2.500]].map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}" fill="${c}"/>`).join('')}`); };
  const rock = (x, y, s) => at(x, y, s, shade(22, .14) + '<path d="M-20 0L-14 -16L1 -23L15 -14L21 0z" fill="#9A90CB"/><path d="M-14 -16L1 -23L-1 -9L-20 0z" fill="#CFC9EC"/><path d="M1 -23L15 -14L-1 -9z" fill="#B5ACDF"/>');
  const gem = (x, y, s, a, b) => at(x, y, s, `<ellipse cx="0" cy="0" rx="26" ry="8" fill="${b}" opacity=".35"/>` + [[-11, 0, .72, -16], [11, 1, .62, 17], [0, 2, 1, 0]].map(q => `<g transform="translate(${q[0]} ${q[1]}) rotate(${q[3]}) scale(${q[2]})"><path d="M0 -42L10 -29L7 0H-7L-10 -29z" fill="${a}"/><path d="M0 -42L-10 -29L-7 0H-1L-2 -28z" fill="${b}"/><path d="M0 -42L10 -29L-2 -28z" fill="#fff" opacity=".6"/></g>`).join(''));
  const steam = (x, y, d) => `<path class="steam" style="animation-delay:${d}s" d="M${x} ${y}q-9 -11 0 -22t0 -22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`;
  const ripple = (x, y, w, o) => `<path d="M${x} ${y}q${w / 4} -5 ${w / 2} 0t${w / 2} 0" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity="${o || .5}"/>`;
  const glint = (x, y, s, d) => `<path class="tw" style="animation-delay:${d}s" transform="translate(${x} ${y}) scale(${s})" d="M0 -9Q1 -1 9 0Q1 1 0 9Q-1 1 -9 0Q-1 -1 0 -9z" fill="#fff"/>`;
  const isle = (x, y, i) => at(x, y, 1, `<ellipse cy="33" rx="66" ry="21" fill="#2F78C4" opacity=".22"/><ellipse cy="25" rx="61" ry="20" fill="#D8F6F3" opacity=".75"/><ellipse cy="23" rx="54" ry="17" fill="#E2C79B"/><ellipse cy="19" rx="54" ry="17" fill="#FBEBCB"/><ellipse cy="15" rx="45" ry="13" fill="#7CC98F"/><ellipse cy="13" rx="45" ry="12" fill="#A5DDA6"/>`) + (i % 2 ? pine(x + 40, y + 16, .42, i) : tree(x + 41, y + 17, .4, true));
  /** 有厚度的台地：側面、底下的影子、上緣亮邊 */
  const terrace = (d, top, side, dy) => `<path d="${d}" transform="translate(6 ${dy + 10})" fill="#2B6B62" opacity=".13"/><path d="${d}" transform="translate(0 ${dy})" fill="${side}"/><path d="${d}" transform="translate(0 ${dy * .45})" fill="${side}"/><path d="${d}" fill="${top}"/><path d="${d}" fill="none" stroke="#fff" stroke-width="3" opacity=".45"/>`;
  const cloud = (x, y, s, o) => at(x, y, s, `<path d="M-92 0a17 17 0 0 1 14 -27a27 27 0 0 1 45 -14a36 36 0 0 1 62 3a24 24 0 0 1 41 14a16 16 0 0 1 12 24z" fill="url(#lkC)" opacity="${o || .9}"/>`);
  const swan = (x, y, s) => at(x, y, s, '<ellipse cx="2" cy="4" rx="26" ry="5" fill="#fff" opacity=".35"/><path d="M-22 -8Q-20 4 0 4Q22 4 26 -14Q14 -10 6 -14Q-8 -20 -13 -9Q-20 -18 -16 -27Q-14 -34 -20 -34Q-26 -33 -26 -27Q-26 -17 -22 -8z" fill="#fff"/><path d="M-26 -31l-9 4 9 2z" fill="#FF9A4D"/><circle cx="-21" cy="-30" r="1.500" fill="#2B2C40"/><path d="M-6 -7Q8 -6 18 -9" stroke="#D5DBF2" stroke-width="2.500" fill="none" stroke-linecap="round"/>');
  const tuft = (x, y, c) => `<path d="M${x - 5} ${y}l-3 -8M${x} ${y}v-10M${x + 5} ${y}l3 -8" stroke="${c}" stroke-width="2.400" stroke-linecap="round" fill="none"/>`;
  const flower = (x, y, c) => `<g fill="${c}"><circle cx="${x - 3}" cy="${y}" r="2.800"/><circle cx="${x + 3}" cy="${y}" r="2.800"/><circle cx="${x}" cy="${y - 3}" r="2.800"/><circle cx="${x}" cy="${y + 3}" r="2.800"/></g><circle cx="${x}" cy="${y}" r="2" fill="#FFF3C9"/>`;
  const scenery = () => {
    const S = D.spots, tw = [], star = Array.from({ length: 170 }, (_, i) => { const x = -800 + (i * 7919) % 3200, y = -490 + (i * 104729) % 470; if (i % 13) return `<circle cx="${x}" cy="${y}" r="${1 + i % 3 * .4}" fill="#fff" opacity="${(.85 - (y + 490) / 640).toFixed(2)}"/>`; tw.push(glint(x, y, .5 + i % 4 * .12, i % 5 * .6)); return ''; }).join('');
    const free = (x, y, r) => Object.values(S).every(q => Math.hypot(q[0] - x, (q[1] + 12 - y) * 1.050) > r) && D.places.every(q => Math.abs(q.x - x) > 116 || Math.abs(q.y - y) > 34);
    const sprinkle = (n, x0, y0, w, h, f) => Array.from({ length: n }, (_, i) => { const x = x0 + (i * 7919 + n * 31) % 997 / 997 * w, y = y0 + (i * 104729 + n * 17) % 991 / 991 * h; return free(x, y, 74) ? f(Math.round(x), Math.round(y), i) : ''; }).join('');
    const wood = Array.from({ length: 92 }, (_, i) => { const x = -800 + i * 35 + (i * 37) % 17, k = x > 380 && x < 1330; return pine(x, (k ? 209 : 216) + (i * 53) % 12, .34 + (i * 29) % 10 / 50, i); }).join('');
    return `<svg class="land" viewBox="-800 -500 3200 1800" aria-hidden="true" preserveAspectRatio="none">
      <defs><linearGradient id="lkS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F2150"/><stop offset=".38" stop-color="#3E3A92"/><stop offset=".62" stop-color="#7A6BD3"/><stop offset=".78" stop-color="#C79BDD"/><stop offset=".9" stop-color="#F8BFC6"/><stop offset="1" stop-color="#FFE3C2"/></linearGradient>
        <linearGradient id="lkF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E57B8"/><stop offset=".6" stop-color="#8179D2"/><stop offset="1" stop-color="#B7AEE9"/></linearGradient>
        <linearGradient id="lkR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E7FD6"/><stop offset="1" stop-color="#D3B5E6"/></linearGradient>
        <linearGradient id="lkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8FD0A4"/><stop offset=".3" stop-color="#ABDDB0"/><stop offset="1" stop-color="#D6F0C4"/></linearGradient>
        <linearGradient id="lkW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9BDF2"/><stop offset=".3" stop-color="#93C3F5"/><stop offset=".7" stop-color="#5FA8EA"/><stop offset="1" stop-color="#4C93DC"/></linearGradient>
        <linearGradient id="lkB" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4C93DC"/><stop offset="1" stop-color="#8CCBF2"/></linearGradient>
        <linearGradient id="lkC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity=".15"/></linearGradient>
        <linearGradient id="lkH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="#FFF3E6" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <linearGradient id="lk2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAE5FA"/><stop offset="1" stop-color="#CFC7EF"/></linearGradient>
        <linearGradient id="lk3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C6ECB4"/><stop offset="1" stop-color="#A6DC9C"/></linearGradient>
        <linearGradient id="lk5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0DF"/><stop offset="1" stop-color="#FBD6BD"/></linearGradient>
        <radialGradient id="lkL"><stop offset="0" stop-color="#F3FBD2" stop-opacity=".9"/><stop offset="1" stop-color="#F3FBD2" stop-opacity="0"/></radialGradient><radialGradient id="lkO"><stop offset="0" stop-color="#FFF6D6" stop-opacity=".95"/><stop offset="1" stop-color="#FFE0B8" stop-opacity="0"/></radialGradient>
        <clipPath id="lkP"><path d="${LAKE}"/></clipPath></defs>
      <rect x="-800" y="-500" width="3200" height="730" fill="url(#lkS)"/>${star}
      <circle cx="1400" cy="150" r="210" fill="url(#lkO)"/><circle cx="1400" cy="128" r="30" fill="#FFF7DC"/>
      <path d="M-800 226L-640 96L-520 168L-360 60L-210 160L-60 84L70 168L210 92L330 160L440 118L560 190V240H-800zM1180 200L1290 128L1370 176L1500 96L1620 170L1760 74L1900 160L2060 82L2200 164L2400 90V240H1180z" fill="url(#lkR)"/><path d="M-360 60L-392 84L-366 92L-344 80L-318 96zM210 92L186 107L208 110L222 104L238 108zM1500 96L1474 114L1496 118L1514 110L1530 118zM1760 74L1728 97L1756 100L1776 90L1796 100z" fill="#fff" opacity=".75"/>
      <path d="${FUJI}" fill="url(#lkF)"/><path d="M902 13Q920 12 938 30C1030 120 1150 190 1330 214H860L880 120z" fill="#463F9C" opacity=".2"/>
      <path d="M768 30Q786 12 804 14L826 20L852 12L878 20L902 13Q920 12 938 30C958 50 978 68 1000 86L972 80L960 102L934 82L918 116L892 86L868 124L846 88L822 112L802 84L776 104L758 82L716 90C736 70 752 48 768 30z" fill="#fff"/><path d="M902 13Q920 12 938 30C958 50 978 68 1000 86L972 80L960 102L934 82L918 116L892 86L884 44z" fill="#CFCBF2" opacity=".75"/>
      <rect x="-800" y="120" width="3200" height="110" fill="url(#lkH)"/>${cloud(470, 176, .9, .8)}${cloud(1210, 186, 1, .85)}${cloud(-190, 150, 1.200, .7)}${cloud(1740, 150, 1.300, .7)}${cloud(120, 64, .7, .5)}
      <path d="M-800 226Q-300 188 60 206T420 204Q640 196 830 200T1260 204Q1480 194 1740 212T2400 208V1300H-800z" fill="url(#lkG)"/>${wood}
      ${[[-300, 420, 340, 130], [230, 520, 260, 80], [1700, 460, 300, 150], [620, 830, 520, 90], [1250, 800, 300, 80], [1130, 250, 160, 50]].map(q => `<ellipse cx="${q[0]}" cy="${q[1]}" rx="${q[2]}" ry="${q[3]}" fill="url(#lkL)"/>`).join('')}

      ${terrace('M74 186Q66 110 176 98T402 106Q474 132 470 230T434 408Q338 456 172 436T54 330Q42 256 74 186z', 'url(#lk2)', '#A093D6', 24)}
      <path d="M96 420l8 22M150 436l3 24M232 442l-3 24M318 436l-6 23M392 418l-9 21" stroke="#8476C2" stroke-width="3" opacity=".6"/>
      ${terrace('M1194 228Q1310 184 1450 236T1560 420Q1566 556 1480 672T1156 712Q1030 704 1042 630T1184 528Q1226 450 1198 380T1194 228z', 'url(#lk5)', '#E3A98A', 20)}
      ${terrace('M262 616Q420 556 620 584T978 602Q1012 666 962 720T600 744T284 722Q232 684 262 616z', 'url(#lk3)', '#6FB878', 20)}
      <path d="M205 650Q270 700 340 690T530 680T715 694T900 680T1115 656T1420 662" fill="none" stroke="#E6CF9F" stroke-width="25" stroke-linecap="round"/><path d="M205 648Q270 698 340 688T530 678T715 692T900 678T1115 654T1420 660" fill="none" stroke="#FBEFD2" stroke-width="20" stroke-linecap="round"/>

      <path d="M-800 560Q-300 520 30 560T262 640Q232 760 60 800T-800 860z" fill="#E6CF9F"/><path d="M-800 556Q-300 516 30 556T258 634Q228 750 60 790T-800 850z" fill="#FDF0D5"/><path d="M-800 620Q-300 566 0 604T196 668Q170 744 30 770T-800 1000z" fill="#C9F1F0"/><path d="M-800 632Q-300 580 -8 616T180 670Q156 734 26 758T-800 980z" fill="url(#lkB)"/>${ripple(-60, 668, 70)}${ripple(20, 726, 60)}${ripple(-220, 706, 90)}${ripple(-330, 660, 70)}

      <path d="${LAKE}" transform="translate(4 12)" fill="#2B6B62" stroke="#2B6B62" stroke-width="40" stroke-linejoin="round" opacity=".12"/><path d="${LAKE}" fill="#E6CF9F" stroke="#E6CF9F" stroke-width="40" stroke-linejoin="round"/><path d="${LAKE}" transform="translate(0 -4)" fill="#FDF0D5" stroke="#FDF0D5" stroke-width="36" stroke-linejoin="round"/>
      <path id="lkpath" d="${LAKE}" fill="#C9F1F0" stroke="#fff" stroke-width="5"/><path d="${LAKE}" transform="translate(837 385) scale(.955) translate(-837 -385)" fill="url(#lkW)"/><path d="${LAKE}" transform="translate(840 412) scale(.74 .66) translate(-840 -400)" fill="#3F86D3" opacity=".22"/>
      <g clip-path="url(#lkP)"><g transform="translate(0 412) scale(1 -.98)" opacity=".34"><path d="${FUJI}" fill="#6B62C4"/><path d="M768 30Q786 12 804 14L902 13Q920 12 938 30L1000 86L960 102L918 116L868 124L822 112L776 104L716 90z" fill="#fff"/></g>${[[600, 246, 150], [760, 232, 180], [960, 240, 140], [700, 300, 90], [900, 292, 100], [1060, 300, 60]].map(q => `<rect x="${q[0]}" y="${q[1]}" width="${q[2]}" height="3.500" rx="1.700" fill="#fff" opacity=".45"/>`).join('')}</g>
      ${[[610, 312, 60], [784, 392, 70], [930, 432, 70], [640, 476, 60], [1010, 346, 50], [700, 520, 60], [1070, 474, 46], [548, 420, 40]].map(q => ripple(...q)).join('')}
      ${at(868, 452, 1, '<ellipse cx="0" cy="16" rx="36" ry="6" fill="#2F78C4" opacity=".3"/><path d="M-30 0Q0 7 30 0L20 15Q0 19 -20 15z" fill="#D9673A"/><path d="M-30 0Q0 7 30 0L28 4Q0 11 -28 4z" fill="#FF9A6B"/><path d="M0 -48V2" stroke="#7D5A47" stroke-width="3.500"/><path d="M3 -46Q28 -26 27 -5Q14 -8 3 -5z" fill="#fff"/><path d="M-3 -38Q-20 -20 -19 -5Q-10 -8 -3 -5z" fill="#E4E0FA"/>')}${swan(604, 462, .62)}${swan(570, 450, .46)}
      ${['fringe', 'em', 'refract', 'doppler', 'wave', 'induct', 'home'].map((k, i) => isle(S[k][0], S[k][1], i)).join('')}

      ${at(204, 648, 1, '<path d="M0 0L104 22L98 44L-8 20z" fill="#8A6246"/><path d="M0 -6L104 16L98 36L-8 12z" fill="#C99A68"/>' + [0, 1, 2, 3, 4, 5].map(i => `<path d="M${14 + i * 16} ${-3 + i * 3.400}l-7 19" stroke="#A67A4E" stroke-width="2"/>`).join('') + [0, 1, 2].map(i => `<path d="M${8 + i * 44} ${-6 + i * 9}v-16" stroke="#7D5A47" stroke-width="6" stroke-linecap="round"/>`).join('') + '<path d="M8 -20Q30 -8 52 -11Q76 0 96 -3" fill="none" stroke="#FDF0D5" stroke-width="2.500"/>')}
      ${at(-46, 640, 1, shade(22) + '<path d="M-15 0L-10 -74H10L15 0z" fill="#fff"/><path d="M-13.500 -22L-12 -42H12L13.500 -22zM-10.600 -62L-10 -74H10L10.600 -62z" fill="#F07F6B"/><path d="M0 -74H10L15 0H4z" fill="#5547DC" opacity=".1"/><path d="M-13 -76h26v5h-26z" fill="#3A3180"/><path d="M-8 -90h16v14h-16z" fill="#FFE07A"/><path d="M-11 -90Q0 -106 11 -90z" fill="#F07F6B"/>')}

      ${at(82, 296, 1, '<path d="M-50 40Q-56 -34 -20 -44Q6 -58 30 -38Q56 -26 50 40z" fill="#8D80CC"/><path d="M-50 40Q-56 -34 -20 -44Q-6 -50 2 -48Q-30 -20 -30 40z" fill="#B5ABE4"/><path d="M-27 40Q-28 -14 0 -18T28 40z" fill="#2E2566"/><path d="M-15 40Q-14 4 0 0T17 40z" fill="#FFC83D" opacity=".3"/><path d="M-31 40V-6M31 40V-6" stroke="#8A6246" stroke-width="7" stroke-linecap="round"/><path d="M-37 -9H37" stroke="#A67A4E" stroke-width="9" stroke-linecap="round"/><path d="M-9 40L-18 60M9 40L16 60M-13 48H12M-17 56H15" stroke="#7D5A47" stroke-width="3"/>')}
      ${gem(268, 292, .95, '#8E6BE8', '#C0A8FA')}${gem(442, 268, .62, '#4FA8F0', '#A5DAFF')}${gem(66, 414, .55, '#F07FB0', '#FFC0DA')}${gem(284, 420, .5, '#4FA8F0', '#A5DAFF')}${rock(272, 168, .95)}${rock(300, 174, .55)}${rock(98, 190, .6)}${rock(420, 414, .7)}
      ${at(1500, 326, 1, '<ellipse cx="0" cy="26" rx="66" ry="25" fill="#E3A98A"/><ellipse cx="0" cy="22" rx="66" ry="25" fill="#fff"/><ellipse cx="0" cy="22" rx="57" ry="19" fill="#6CCBDD"/><ellipse cx="-8" cy="18" rx="34" ry="9" fill="#B5EEF0"/><ellipse cx="-34" cy="66" rx="42" ry="16" fill="#E3A98A"/><ellipse cx="-34" cy="62" rx="42" ry="16" fill="#fff"/><ellipse cx="-34" cy="62" rx="35" ry="11.500" fill="#7FD6E2"/><path d="M-26 44q-3 8 -5 14" stroke="#B5EEF0" stroke-width="9" stroke-linecap="round"/>')}
      ${at(1392, 404, 1, shade(40) + '<path d="M-28 0V-30H28V0z" fill="#FBEBCB"/><path d="M6 0V-30H28V0z" fill="#EFD3AC"/><path d="M-38 -28L-22 -52H22L38 -28z" fill="#5A4FB0"/><path d="M-38 -28L-22 -52H0L-8 -28z" fill="#7A6FD0"/><path d="M-11 0V-19H11V0z" fill="#7D5A47"/><path d="M-13 -21H13V-10H7V-20M0 -21V-10" fill="#F07F6B"/><path d="M-13 -21H13V-11H-13z" fill="#F07F6B"/><path d="M-4.500 -20v9M4.500 -20v9" stroke="#fff" stroke-width="1.500"/>')}
      ${at(1186, 700, 1, '<ellipse cy="4" rx="40" ry="14" fill="#E3A98A"/><ellipse rx="40" ry="14" fill="#fff"/><ellipse rx="33" ry="10" fill="#6CCBDD"/><ellipse cx="-5" cy="-2" rx="18" ry="4.500" fill="#B5EEF0"/>')}
      ${at(1246, 104, .92, '<path d="M-70 46Q-40 6 0 6T74 46z" fill="#9B90DA"/><path d="M-24 12V-10H24V12z" fill="#E9E6FC"/><path d="M4 12V-10H24V12z" fill="#CFC9EC"/><path d="M-27 -10A27 25 0 0 1 27 -10z" fill="#fff"/><path d="M8 -34A27 25 0 0 1 27 -10H10z" fill="#DAD5F6"/><path d="M0 -32L17 -54L27 -46L11 -24z" fill="#FFC83D"/><path d="M-6 12V-2H6V12z" fill="#5A4FB0"/>')}
      ${at(462, 66, .8, '<path d="M0 -44C26 -44 34 -20 22 0L8 20H-8L-22 0C-34 -20 -26 -44 0 -44z" fill="#FF9A6B"/><path d="M0 -44C10 -36 12 -4 5 20H-5C-12 -4 -10 -36 0 -44z" fill="#FFE07A"/><path d="M-22 0C-34 -20 -26 -44 0 -44C-20 -34 -20 -8 -8 20z" fill="#F07F6B"/><path d="M-7 20L-5 31M7 20L5 31" stroke="#7D5A47" stroke-width="1.500"/><path d="M-7 31h14l-2 10H-5z" fill="#A67A4E"/>')}
      ${at(D.vault[0], D.vault[1], 1, '<ellipse cy="36" rx="66" ry="19" fill="#2B6B62" opacity=".14"/><ellipse cy="30" rx="60" ry="17" fill="#6A5FC4"/><ellipse cy="25" rx="60" ry="17" fill="#A79DEB"/><ellipse cy="25" rx="44" ry="11" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="9 7" opacity=".8"/><path d="M-34 24L-20 -10M34 24L20 -10" stroke="#5A4FB0" stroke-width="7" stroke-linecap="round"/>')}

      ${sprinkle(46, 268, 600, 700, 130, (x, y, i) => i % 3 ? flower(x, y, ['#FF9FB8', '#fff', '#FFD24D', '#B79CF5'][i % 4]) : tuft(x, y, '#5FAE6C'))}${sprinkle(70, -700, 260, 2900, 640, (x, y, i) => (x > 470 && x < 1200 && y < 600) || (x > 1040 && x < 1570) || x < 480 && y < 470 && x > 40 || (x < 270 && y > 540) || (x > 240 && x < 1010 && y > 570 && y < 770) ? '' : i % 4 ? tuft(x, y, '#6DBB83') : flower(x, y, ['#fff', '#FFE07A', '#FFC0DA'][i % 3]))}${sprinkle(12, 1210, 560, 260, 130, (x, y) => tuft(x, y, '#DDA27F'))}
      ${[[486, 300, .9, 1], [470, 474, 1, 1], [500, 516, .66, 1], [1186, 288, .8, 1], [1190, 560, .72, 1], [1052, 588, .95, 1], [230, 556, .85, 0], [256, 494, .7, 0], [548, 600, .55, 1], [806, 748, .8, 1], [1010, 760, .9, 0], [430, 760, .7, 0], [1560, 640, .95, 1], [1350, 246, .6, 0], [1452, 420, .55, 1], [1640, 520, 1.100, 0], [-150, 520, 1, 1], [-300, 470, 1.100, 0], [1820, 600, 1.200, 1], [130, 836, 1, 0], [700, 850, 1.100, 1], [1200, 850, 1.100, 0], [380, 880, 1.200, 1], [1500, 800, 1.100, 0], [950, 900, 1.300, 0], [1750, 830, 1.400, 1]].map(q => tree(q[0], q[1], q[2], q[3])).join('')}
      ${[[20, 470, .95], [-20, 490, 1.200], [280, 548, .8], [496, 250, .7], [1212, 250, .66], [1592, 560, 1.250], [1610, 600, 1], [1560, 742, 1.100], [1590, 330, 1.100], [1630, 300, .9], [-80, 440, 1.200], [-190, 420, 1.350], [-240, 540, 1.300], [-420, 480, 1.500], [1680, 420, 1.300], [1740, 480, 1.400], [1880, 420, 1.500], [1700, 700, 1.400], [-160, 330, 1.100], [-300, 310, 1.250], [-480, 340, 1.400], [1720, 290, 1.100], [1860, 300, 1.300], [250, 800, 1.100], [560, 830, 1.100], [860, 830, 1], [1060, 820, 1.200], [1360, 780, 1], [240, 850, 1.300], [1660, 860, 1.500]].sort((a, b) => a[1] - b[1]).map((q, i) => pine(q[0], q[1], q[2], i)).join('')}
    </svg><svg class="land fx" viewBox="-800 -500 3200 1800" aria-hidden="true">${tw.join('')}${steam(1478, 338, 0)}${steam(1500, 330, .9)}${steam(1522, 340, 1.700)}${steam(1182, 694, .5)}${[[640, 270, .9, 0], [806, 268, .7, .7], [900, 372, .8, 1.200], [676, 390, .7, .4], [1062, 330, .7, .9], [890, 540, .8, .2], [596, 470, .6, 1.400], [1010, 440, .6, .5]].slice(0, 6).map(q => glint(...q)).join('')}${Array.from({ length: 8 }, (_, i) => `<path class="petal" style="animation-delay:${-i * 1.300}s;animation-duration:${11 + i % 5 * 2}s" transform="translate(0 0)" d="M${380 + (i * 317) % 900} ${200 + (i * 131) % 330}q5 -6 9 0q-3 7 -9 0z" fill="#FFB7D0"/>`).join('')}</svg>`;   // 會動的獨立一層，不用每一格重畫整片風景
  };

  // ---------- 概念連線：自動挑一個不會穿過其他地點的彎度 ----------
  const P = id => D.spots[id], curve = (a, b, k) => { const mx = (a[0] + b[0]) / 2 - (b[1] - a[1]) * k, my = (a[1] + b[1]) / 2 + (b[0] - a[0]) * k; return t => [lerp(lerp(a[0], mx, t), lerp(mx, b[0], t), t), lerp(lerp(a[1], my, t), lerp(my, b[1], t), t)]; };
  const route = (from, to) => {
    const a = P(from), b = P(to), others = Object.keys(D.spots).filter(k => k !== from && k !== to).map(P); let best = null;
    for (const k of [.08, -.08, .16, -.16, .26, -.26, .38, -.38, .5, -.5]) {
      const c = curve(a, b, k); let near = 1e9, out = 0;
      for (let i = 2; i < 39; i++) { const p = c(i / 40); others.forEach(o => { near = Math.min(near, Math.hypot(p[0] - o[0], (p[1] - o[1] - 12) * 1.100)); }); if (p[1] < 34 || p[1] > 785 || p[0] < 20 || p[0] > 1580) out++; }
      const cost = Math.max(0, 74 - near) * 8 + Math.abs(k) * 190 + out * 30; if (!best || cost < best.cost) best = { cost, c };
    }
    return best.c;
  };
  const ways = D.links.map(l => ({ a: l[0], b: l[2], c: route(l[0], l[2]) }));
  const clear = (p, o, r) => { const dx = p[0] - o[0], dy = p[1] - o[1]; return Math.hypot(dx, dy) > r && !(Math.abs(dx) < o[2].length * 9 + 14 && dy > 0 && dy < r + 18); };   // 線不壓到圖示和名稱
  const lineOf = w => { const A = P(w.a), B = P(w.b), q = []; for (let i = 0; i <= 60; i++) { const p = w.c(i / 60); if (clear(p, A, 40) && clear(p, B, 52)) q.push(p); } return q; };

  let here = null;                      // 水宮鳥目前的位置，離開首頁再回來還在原地

  /** 四種難度。to 是還沒開放時的說明 */
  const TIER = [['簡單', '一步一步看懂概念'], ['普通', '學測程度'], ['困難', '選修物理程度', '困難版會放選修物理的內容，還沒開放。先把普通版走完吧！'], ['煉獄', '挑戰自己', '煉獄版還在山的另一邊，還沒開放。']];

  WL.viewLake = (root, pick) => {
    const sv = store.get(), BL = WL.baseId; if (pick) sv.tier = BL(pick) === pick ? 1 : 2; const tier = sv.tier === 2 ? 2 : 1, sx = tier === 2 ? '2' : ''; if (pick) pick = BL(pick);
    const Ls = tier === 2 ? WL.lessons2 : WL.lessons, no = id => WL.lessons.findIndex(L => L.id === id) + 1, LV = id => WL.find(BL(id) + sx) || WL.find(BL(id)), ready = id => tier === 1 || !!WL.find(BL(id) + '2'), full = id => ready(id) && tier === 1 && WL.stars(LV(id)).every(Boolean), got = id => ready(id) && !!WL.stars(LV(id))[0], K = WL.COURSE;
    const nx = Ls.find(L => !WL.stars(L)[0]) || (tier === 1 && Ls.find(L => !full(L.id))) || null, begun = Object.values(store.get().levels).some(s => s.predict != null), bk = WL.backTo && WL.backTo(), n = Ls.filter(L => got(L.id)).length;
    const cta = bk ? { id: bk.id, href: `#level-${bk.id}-${bk.at}`, t: `走回去：${WL.spotName(bk.id)} 第 ${bk.at} 步` } : nx ? { id: BL(nx.id), href: `#home-${nx.id}`, t: `${begun ? '下一站' : '第一站'}：${WL.spotName(BL(nx.id))}` } : { id: null, href: '#vault', t: '前往火箭發射台' }; if (bk) cta.id = BL(bk.id);
    root.innerHTML = `<div class="lake"><h1 class="sr" tabindex="-1">${esc(K.lake.title)}</h1>
      <div class="world" style="width:${D.w}px;height:${D.h}px">${scenery()}
        <svg class="ways" viewBox="0 0 ${D.w} ${D.h}" aria-hidden="true">${ways.map((w, i) => { const q = lineOf(w); if (q.length < 2) return ''; const e = q[q.length - 1], r = q[Math.max(0, q.length - 4)], an = Math.atan2(e[1] - r[1], e[0] - r[0]) * 180 / Math.PI; return `<g data-i="${i}" class="${LV(w.a).ch === LV(w.b).ch ? '' : 'far'}" style="--c:${COL[LV(w.a).ch - 1]}"><path d="M${q.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L')}"/><path class="hd" transform="translate(${f1(e[0])} ${f1(e[1])}) rotate(${f1(an)})" d="M-3 -8L11 0L-3 8z"/></g>`; }).join('')}</svg>
        ${D.places.map((p, i) => `<button type="button" class="place" data-ch="${i}" style="left:${p.x}px;top:${p.y}px;--c:${COL[i]}" aria-label="第 ${i + 1} 章 ${p.n}：${esc(K.chapters[i])}"><i>${i + 1}</i><b>${p.n}</b><small>${esc(K.chapters[i])}</small></button>`).join('')}
        ${WL.lessons.map(L => { const s = P(L.id); return `<button type="button" class="spot ${ready(L.id) ? '' : 'soon'} ${full(L.id) ? 'full' : got(L.id) ? 'got' : ''} ${cta.id === L.id ? 'nx' : ''}" data-id="${L.id}" style="left:${s[0]}px;top:${s[1]}px;--c:${COL[L.ch - 1]}"><i><svg viewBox="0 0 48 48" aria-hidden="true">${D.glyph[L.id]}</svg></i><span>${esc(s[2])}</span></button>`; }).join('')}
        <a class="rk" href="#vault" style="left:${D.vault[0]}px;top:${D.vault[1]}px"><svg viewBox="0 0 60 96" aria-hidden="true"><path d="M30 4Q48 24 46 62H14Q12 24 30 4z" fill="#fff" stroke="#5B50B8" stroke-width="3"/><circle cx="30" cy="36" r="8" fill="#9CCBF2" stroke="#5B50B8" stroke-width="3"/><path d="M14 48L3 68L15 64M46 48L57 68L45 64M20 62h20l-4 9H24z" fill="#FF793F" stroke="#5B50B8" stroke-width="3" stroke-linejoin="round"/></svg><span>火箭發射台</span></a>
        <div class="bird"><i class="float"></i><div class="bd"></div>${begun ? '' : `<p class="tipl">${esc(K.lake.tip)}</p>`}</div></div>
      <div class="bar"><div class="who"><b>${esc(K.lake.title)}</b><span>${tier === 2 ? '普通版：' : ''}走過 ${n} / ${Ls.length} 個地方</span></div><a class="btn" href="${cta.href}" data-cta>${esc(cta.t)}${icon('next')}</a><button type="button" class="btn soft" data-all aria-pressed="false">${icon('share')}<span>概念地圖</span></button><a class="btn soft" href="#list">${icon('list')}<span>清單</span></a></div>
      <div class="tiers" role="radiogroup" aria-label="難度">${TIER.map((q, i) => `<button type="button" role="radio" data-t="${i + 1}" aria-checked="${tier === i + 1}" ${q[2] ? 'class="lk"' : ''} title="${q[1]}">${q[2] ? icon('lock') : ''}${q[0]}</button>`).join('')}</div>
      <div class="zoom"><button type="button" data-z="1.3" aria-label="放大">＋</button><button type="button" data-z=".77" aria-label="縮小">－</button><button type="button" data-f aria-label="全螢幕">${icon('full')}</button></div>
      <aside class="card" hidden aria-live="polite"></aside></div>`;
    const el = $('.lake', root), world = $('.world', root), card = $('.card', root), bird = $('.bird', root), bd = $('.bd', bird), water = $('#lkpath', root);
    let s = 1, ox = 0, oy = 0, fit = 1, W = 0, H = 0, raf = 0, cam = null, sel = null, walk = null, keys = {}, last = 0, face = '', dead = false;

    // ---------- 鏡頭 ----------
    const wide = () => W >= 900, room = () => { if (card.hidden) return [0, 0]; return wide() ? [(card.classList.contains('left') ? 1 : -1) * (card.offsetWidth + 24), 0] : [0, card.offsetHeight]; };
    /** 地圖能移動的範圍 [左右最小, 最大, 上下最小, 最大]；說明卡打開時多讓一點，選到的地方才不會被蓋住 */
    const range = () => {
      const vw = D.w * s, vh = D.h * s, h = H - pad(), q = room(), cw = !card.hidden && wide() ? card.offsetWidth + 14 : 0, left = card.classList.contains('left');
      let x0 = Math.min(0, W - vw), x1 = Math.max(0, W - vw); if (vw <= W) x0 = x1 = (W - vw) / 2;
      if (cw && left) { x1 = Math.max(x1, Math.min(cw, W - vw + 60)); if (vw <= W) x0 = x1; } else if (cw) { x0 = Math.min(x0, Math.max(W - cw - vw, -60)); if (vw <= W) x1 = x0; }
      let y0 = Math.min(0, h - vh), y1 = 0; if (vh <= h) y0 = y1 = (h - vh) / 2; if (q[1]) y0 = Math.min(y0, H - q[1] - vh); return [x0, x1, y0, y1];
    };
    const hold = p => { const r = range(); return [Math.min(r[1], Math.max(r[0], p[0])), Math.min(r[3], Math.max(r[2], p[1]))]; };
    const pad = () => wide() ? 76 : 0;      // 桌機底部列佔的高度，地圖不會被它蓋住
    const paint = () => { if (!cam) [ox, oy] = hold([ox, oy]); world.style.setProperty('--ls', Math.min(1.450, Math.max(1, .9 / s)).toFixed(3)); world.style.transform = `translate(${f1(ox)}px,${f1(oy)}px) scale(${s.toFixed(4)})`; };
    const size = () => { const r = el.getBoundingClientRect(), first = !W; if (!r.width) return; const mid = [(W / 2 - ox) / s, (H / 2 - oy) / s]; W = r.width; H = r.height; fit = Math.max(wide() ? .58 : .68, Math.min(W / D.w, (H - pad()) / D.h)); const keep = !first && Math.abs(s - fit) > .001 && s > fit; if (!keep) s = fit; if (first) look(here, true); else { ox = W / 2 - mid[0] * s; oy = H / 2 - mid[1] * s; paint(); } };
    /** 把世界座標 p 帶到畫面中間（說明卡沒蓋到的那一塊） */
    const look = (p, now) => { const q = room(), cx = (W + q[0]) / 2, cy = (H - q[1]) / 2, to = hold([cx - p[0] * s, cy - p[1] * s]); if (now || WL.reduced()) { [ox, oy] = to; cam = null; paint(); } else cam = to; };
    // 縮放停下來後，讓瀏覽器用新的大小重畫一次，字才不會糊
    let ct = 0; const crisp = () => { clearTimeout(ct); ct = setTimeout(() => { el.classList.add('crisp'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('crisp'))); }, 180); };
    const zoom = (k, x, y) => { const z = Math.min(1.900, Math.max(Math.min(fit, Math.max(.5, W / D.w)), s * k)), wx = (x - ox) / s, wy = (y - oy) / s; s = z; ox = x - wx * s; oy = y - wy * s; cam = null; paint(); crisp(); };

    // ---------- 水宮鳥 ----------
    const wet = p => { try { const q = water.ownerSVGElement.createSVGPoint(); q.x = p[0]; q.y = p[1]; return water.isPointInFill(q) && !Object.values(D.spots).some(k => Math.hypot(k[0] - p[0], (k[1] + 34 - p[1]) * 2) < 60); } catch (e) { return false; } };
    const mood = m => { if (face !== m) { face = m; bd.innerHTML = WL.bird(m); } };
    const put = (p, hop) => { here = p; bird.style.transform = `translate(${f1(p[0])}px,${f1(p[1])}px)`; bd.style.transform = `translateY(${f1(-(hop || 0))}px)`; bird.classList.toggle('swim', wet(p)); };
    const stand = id => { const q = P(id); return [q[0] - 60, q[1] + 30]; };
    const go = (to, via, end) => { const from = here, d = Math.hypot(to[0] - from[0], to[1] - from[1]); if (d < 4 || WL.reduced()) { put(to); if (end) end(); return; } walk = { f: via || (t => [lerp(from[0], to[0], t), lerp(from[1], to[1], t)]), from, to, t: 0, d: Math.min(1.700, Math.max(.4, d / 520)), end }; mood('joy'); };
    const splash = p => { const r = document.createElement('i'); r.className = 'rip'; r.style.left = p[0] + 'px'; r.style.top = p[1] + 'px'; world.appendChild(r); setTimeout(() => r.remove(), 1300); };

    // ---------- 說明卡與連線 ----------
    const mark = () => {
      const pre = sel ? WL.before(sel).map(q => q.id) : [], aft = sel ? WL.next(sel).map(q => q.id) : [];
      el.classList.toggle('focus', !!sel); $$('.spot', root).forEach(b => { const i = b.dataset.id; b.classList.toggle('on', i === sel); b.classList.toggle('pre', pre.includes(i)); b.classList.toggle('aft', aft.includes(i)); });
      $$('.ways g', root).forEach(g => { const w = ways[g.dataset.i]; g.classList.toggle('pre', w.b === sel); g.classList.toggle('aft', w.a === sel); });
    };
    const chip = (q, back) => `<li><button type="button" data-to="${q.id}" style="--c:${COL[LV(q.id).ch - 1]}"><i><svg viewBox="0 0 48 48" aria-hidden="true">${WL.glyph(q.id)}</svg></i><span><b>${esc(WL.spotName(q.id))}${back && got(q.id) ? '<em>學過了</em>' : ''}</b><small>${esc(q.why)}</small></span></button></li>`;
    const close = () => { sel = null; card.hidden = true; el.classList.remove('carded', 'cardl'); mark(); if (WL.reduced()) paint(); else cam = hold([ox, oy]); };
    const open = (id, quiet) => {
      if (BL(id) !== id) id = BL(id); const lid = id + (ready(id) ? sx : ''), L = LV(id), pre = WL.before(id), aft = WL.next(id), old = sel, p = P(id), st = store.level(lid); sel = id;
      card.hidden = false; el.classList.add('carded'); { const cut = v => [id, id, id, id, ...pre.map(q => q.id), ...aft.map(q => q.id)].filter(k => v ? P(k)[0] < 500 : P(k)[0] > 1100).length, a = cut(true), z = cut(false), l = a === z ? p[0] > D.w / 2 : a < z;   // 放在比較不會蓋到相關地點的那一邊
        card.classList.toggle('left', l); el.classList.toggle('cardl', l); } card.style.setProperty('--c', COL[L.ch - 1]);
      card.innerHTML = `<button type="button" class="cx" aria-label="關閉">${icon('x')}</button><p class="cn">${tier === 2 ? '<b class="tier">' + (ready(id) ? '普通版' : '簡單版') + '</b>' : ''}第 ${no(id)} 關・${esc(WL.spotName(id))}</p><h2>${WL.clause(L.question)}</h2>${ready(id) ? '' : '<p class="soonp">這裡的普通版還在準備，先走簡單版。</p>'}<div class="cgo"><a class="btn" href="#level-${lid}">${got(id) ? '再走一次' : st.predict != null ? '繼續學' : '進去學'}${icon('next')}</a><a class="link" href="#free-${lid}">直接玩實驗</a></div>${tier === 2 && ready(id) ? `<h3 class="hl">這裡會學到</h3><ol class="secs">${WL.teach[lid].steps.map((q, i) => [q.sec, i + 1]).filter(q => q[0]).map(q => `<li><a href="#level-${lid}-${q[1]}">${esc(q[0])}</a></li>`).join('')}</ol>` : ''}
        ${pre.length ? `<h3 class="hp">先會這些，會比較好懂</h3><ul class="plist">${pre.map(q => chip(q, true)).join('')}</ul>` : '<p class="c0">這裡不用先學別的，可以直接開始。</p>'}
        ${aft.length ? `<h3 class="ha">學完可以接著去</h3><ul class="plist">${aft.map(q => chip(q)).join('')}</ul>` : ''}
        <details><summary>這一關的重點</summary><ul class="kc">${(L.top || []).map(q => `<li>${tex(WL.teach[lid].steps[q - 1].note)}</li>`).join('')}</ul></details>`;
      card.scrollTop = 0; $('.cx', card).onclick = () => { close(); const b = $(`.spot[data-id="${id}"]`, root); if (b) b.focus({ preventScroll: true }); };
      $$('[data-to]', card).forEach(b => { b.onclick = () => open(b.dataset.to); });
      mark(); el.classList.add('used');
      // 兩地之間有概念連線，就沿著那條路走
      const w = old && ways.find(q => (q.a === old && q.b === id) || (q.b === old && q.a === id)), to = stand(id), from = here;
      const via = w && ((t) => { const u = w.a === old ? t : 1 - t, q = w.c(u); return [q[0] - 60 * (1 - Math.sin(Math.PI * t) * .7), q[1] + 30 * (1 - Math.sin(Math.PI * t) * .6)]; }), near = via && Math.hypot(via(0)[0] - from[0], via(0)[1] - from[1]) < 60;
      if (quiet) { put(to); mood('teach'); look(p, true); } else { go(to, near ? via : null, () => mood('teach')); look(p); }
      if (history.replaceState && location.hash !== '#home-' + lid) history.replaceState(null, '', '#home-' + lid);
    };

    // ---------- 操作 ----------
    const ptr = new Map(); let drag = null, pin = 0;
    const local = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('pointerdown', e => { if (e.target.closest('.card,.bar,.zoom,.tiers')) return; ptr.set(e.pointerId, local(e)); if (ptr.size === 1) drag = { p: local(e), ox, oy, moved: false, on: e.target.closest('button,a') }; else { const q = [...ptr.values()]; pin = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (drag) drag.moved = true; } });
    const move = e => {
      if (!ptr.has(e.pointerId)) return; const p = local(e); ptr.set(e.pointerId, p);
      if (ptr.size === 2) { const q = [...ptr.values()], d = Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]); if (pin) zoom(d / pin, (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2); pin = d; return; }
      if (!drag) return; const dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]; if (!drag.moved && Math.hypot(dx, dy) < 7) return; drag.moved = true; el.classList.add('drag'); cam = null; ox = drag.ox + dx; oy = drag.oy + dy; paint();
    };
    const up = e => {
      if (!ptr.delete(e.pointerId)) return; el.classList.remove('drag'); if (ptr.size) { drag = null; return; }
      const d = drag; drag = null; if (!d || e.type === 'pointercancel') return; if (d.moved) { el.dataset.dragged = 1; setTimeout(() => { delete el.dataset.dragged; }, 60); return; }
      if (d.on) return; const p = local(e), w = [Math.min(D.w - 20, Math.max(20, (p[0] - ox) / s)), Math.min(D.h - 6, Math.max(70, (p[1] - oy) / s))];
      if (sel) close(); el.classList.add('used'); go(w, null, () => { mood(wet(w) ? 'wow' : 'happy'); if (wet(w)) splash(w); }); if (wet(w)) splash(w);
    };
    el.addEventListener('scroll', () => { el.scrollLeft = el.scrollTop = 0; });      // 地圖只靠鏡頭移動，不讓瀏覽器自己捲
    el.addEventListener('focusin', e => { const b = e.target.closest('.spot'); if (b && b.matches(':focus-visible') && b.dataset.id !== sel) look(P(b.dataset.id)); });
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    el.addEventListener('click', e => { if (el.dataset.dragged && !e.target.closest('.card,.bar,.zoom,.tiers')) { e.preventDefault(); e.stopPropagation(); } }, true);
    el.addEventListener('wheel', e => { if (e.target.closest('.card')) return; e.preventDefault(); zoom(Math.exp(-e.deltaY * .0014), ...local(e)); }, { passive: false });
    $$('.spot', root).forEach(b => { b.onclick = () => open(b.dataset.id); });
    $$('.place', root).forEach(b => { b.onclick = () => { const c = +b.dataset.ch, first = WL.lessons.find(L => L.ch === c + 1 && !got(L.id)) || WL.lessons.find(L => L.ch === c + 1); open(first.id); }; });
    $$('[data-t]', root).forEach(b => { b.onclick = () => { const i = +b.dataset.t; if (TIER[i - 1][2]) return WL.toast(TIER[i - 1][2]); if (i === tier) return; store.get().tier = i; store.save(); if (location.hash.length > 5 && location.hash !== '#home') location.hash = 'home'; else dispatchEvent(new Event('hashchange')); }; });
    $$('[data-z]', root).forEach(b => { b.onclick = () => zoom(+b.dataset.z, W / 2, H / 2); }); $('[data-f]', root).onclick = () => WL.fullscreen(el);
    $('[data-cta]', root).onclick = e => { if (cta.href.startsWith('#home-')) { e.preventDefault(); open(cta.id); } };
    const all = $('[data-all]', root); all.onclick = () => { const v = !el.classList.contains('all'); el.classList.toggle('all', v); all.setAttribute('aria-pressed', v); el.classList.add('used'); if (v && sel) close(); if (v) { s = Math.min(fit, Math.max(.5, W / D.w)); look(W / D.w < .5 ? here : [D.w / 2, D.h / 2], true); } else { s = fit; look(here, true); } crisp(); };
    const DIR = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    const kd = e => { if (e.target.closest && e.target.closest('dialog,input,.card')) { if (e.key === 'Escape' && sel) close(); return; } if (DIR[e.key]) { e.preventDefault(); keys[e.key] = 1; walk = null; el.classList.add('used'); if (sel) close(); mood('joy'); } else if (e.key === 'Escape' && sel) close(); };
    const ku = e => { if (!DIR[e.key]) return; delete keys[e.key]; if (Object.keys(keys).length) return; const id = Object.keys(D.spots).find(k => Math.hypot(P(k)[0] - here[0] - 10, P(k)[1] - here[1] + 14) < 66); id ? open(id) : mood('happy'); };
    addEventListener('keydown', kd); addEventListener('keyup', ku); const blur = () => { keys = {}; }; addEventListener('blur', blur);

    const tick = t => {
      if (dead) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
      if (cam) { const k = 1 - Math.exp(-dt * 6); ox += (cam[0] - ox) * k; oy += (cam[1] - oy) * k; if (Math.hypot(cam[0] - ox, cam[1] - oy) < .6) { [ox, oy] = cam; cam = null; } paint(); }
      const ks = Object.keys(keys); if (ks.length) { let dx = 0, dy = 0; ks.forEach(k => { dx += DIR[k][0]; dy += DIR[k][1]; }); const m = Math.hypot(dx, dy) || 1, p = [Math.min(D.w - 20, Math.max(20, here[0] + dx / m * 300 * dt)), Math.min(D.h - 6, Math.max(70, here[1] + dy / m * 300 * dt))]; put(p, Math.abs(Math.sin(t / 90)) * 9); look(p); return; }
      if (walk) { walk.t = Math.min(1, walk.t + dt / walk.d); const u = walk.t, e = u < .5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, q = walk.f(e), z = Math.min(1, e * 5), p = [lerp(walk.from[0], q[0], z), lerp(walk.from[1], q[1], z)]; put(p, wet(p) ? 0 : Math.abs(Math.sin(u * walk.d * 11)) * 11); if (walk.t >= 1) { const w = walk; walk = null; put(w.to); if (w.end) w.end(); } }
    };
    if (!here) here = stand(cta.id || 'scale');
    const ob = new ResizeObserver(size); mood('happy'); put(here); size(); ob.observe(el);
    if (pick && P(pick)) open(pick, true); mark(); raf = requestAnimationFrame(tick);
    return () => { dead = true; cancelAnimationFrame(raf); ob.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', blur); };
  };
})();
