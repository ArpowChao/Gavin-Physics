/*
 * art.js：線條圖示、六關情境插圖、密碼任務的房間場景（全部是原創 SVG）。
 */
(function () {
  WL.ICONS = {
    hand: '<path d="M18 11v-1a2 2 0 0 0-4 0M14 10V9a2 2 0 0 0-4 0v1M10 9.500V4a2 2 0 0 0-4 0v10M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.800 0-4.500-.86-5.990-2.340l-3.600-3.600a2 2 0 0 1 2.830-2.820L7 15"/>',
    map: '<path d="M4 17c3-8 5-8 8 0s5 0 8-8"/><circle cx="4" cy="17" r="1.6"/><circle cx="20" cy="9" r="1.6"/>',
    flask: '<path d="M9 3h6M10 3v6l-5.5 9.2A1.9 1.9 0 0 0 6.200 21h11.600a1.900 1.900 0 0 0 1.700-2.800L14 9V3M7.500 15h9"/>',
    lock: '<rect x="4.500" y="10.500" width="15" height="10" rx="3"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2.500"/>',
    star: '<path d="M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/>',
    book: '<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>',
    big: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20.500h8"/>',
    share: '<circle cx="5" cy="12" r="2.500"/><circle cx="18" cy="5" r="2.500"/><circle cx="18" cy="19" r="2.500"/><path d="M7.300 10.800L15.700 6.200M7.300 13.200l8.400 4.600"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6v.1M4.500 12v.1M4.500 18v.1"/>',
    next: '<path d="M5 12h14M13 6l6 6-6 6"/>', back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', bulb: '<path d="M9 17.500h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.6.5 1 1.100 1 1.800h5c0-.7.400-1.300 1-1.800A6 6 0 0 0 12 3z"/>',
    sliders: '<path d="M3 7h5M13 7h8M3 17h9M17 17h4"/><circle cx="10.500" cy="7" r="2.500"/><circle cx="14.500" cy="17" r="2.500"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11.500v4.500M12 8v.1"/>',
    retry: '<path d="M4 12a8 8 0 1 0 2.600-5.900M4 4v5h5"/>', down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const B = (m, x, y, s) => WL.bird(m, `x="${x}" y="${y}" width="${s}" height="${s}"`);
  const sin = (x0, x1, y, a, l, p) => { let d = ''; for (let x = x0; x <= x1; x += 3) d += (d ? 'L' : 'M') + x + ' ' + (y - a * Math.sin((x - x0) / l * 6.283 + (p || 0))).toFixed(1); return d; };
  const wrap = s => `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`;
  WL.art = {
    rope: wrap(`<path d="M60 62h210M60 142h210" stroke="#C9D2EE" stroke-width="2" stroke-dasharray="3 7"/>
      <path d="${sin(66, 262, 62, 17, 98)}" fill="none" stroke="#8D97B4" stroke-width="6"/><path d="${sin(66, 262, 142, 17, 49)}" fill="none" stroke="#5547DC" stroke-width="6"/>
      ${Array.from({ length: 14 }, (_, r) => `<rect x="${274 + r % 2 * 10}" y="${26 + r * 11}" width="10" height="11" fill="#20253C"/><rect x="${284 - r % 2 * 10}" y="${26 + r * 11}" width="10" height="11" fill="#fff"/>`).join('')}
      ${B('think', 14, 30, 58)}${B('happy', 14, 110, 58)}`),
    string: wrap(`<rect x="286" y="40" width="12" height="128" rx="6" fill="#20253C"/><path d="M62 104q56 -78 112 0t112 0" fill="none" stroke="#FF793F" stroke-width="6"/><path d="M62 104q56 78 112 0t112 0" fill="none" stroke="#FF793F" stroke-width="3" stroke-dasharray="2 9" opacity=".8"/>
      <circle cx="174" cy="104" r="7" fill="#20253C" stroke="#fff" stroke-width="3"/>${B('wow', 8, 72, 66)}<path d="M160 44q14 -12 28 0M166 34q8 -7 16 0" fill="none" stroke="#FFC83D" stroke-width="4"/>`),
    tube: wrap(`<rect x="126" y="50" width="52" height="136" rx="14" fill="#fff"/><path d="M126 116h52v56a14 14 0 0 1 -14 14h-24a14 14 0 0 1 -14 -14z" fill="#5C8FF5"/><path d="M126 116h52" stroke="#2F5BD8" stroke-width="4"/>
      <path d="M126 46v126a14 14 0 0 0 14 14h24a14 14 0 0 0 14 -14V46" fill="none" stroke="#B9C3E2" stroke-width="5"/><path d="M134 24h32q12 0 12 9t-12 9h-32M178 33h34" fill="none" stroke="#20253C" stroke-width="6"/>
      <path d="M112 12q-16 20 0 42M98 4q-26 30 0 60" fill="none" stroke="#FF793F" stroke-width="5"/>${[62, 78, 94].map((y, i) => [138, 152, 166].map(x => `<circle cx="${x}" cy="${y + i}" r="2.600" fill="#5547DC"/>`).join('')).join('')}
      <path d="M192 116v-24M192 116v24M186 98l6 -7 6 7M186 134l6 7 6 -7" fill="none" stroke="#395FE9" stroke-width="4"/>${B('wow', 222, 88, 84)}`),
    light: wrap(`<path d="M0 82q20 -8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V200H0z" fill="#A9CCFF"/><path d="M0 82q20 -8 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0" fill="none" stroke="#fff" stroke-width="4"/>
      <path d="M92 152L190 82" fill="none" stroke="#FF793F" stroke-width="10"/><path d="M198 84L276 140" fill="none" stroke="#FF793F" stroke-width="5" stroke-dasharray="2 12" opacity=".75"/><path d="M190 30v110" stroke="#7F8DB8" stroke-width="2.500" stroke-dasharray="5 7"/><path d="M200 74L272 30" fill="none" stroke="#FF793F" stroke-width="5" stroke-dasharray="2 12" opacity=".75"/><path d="M284 74c0 -13 20 -13 20 0c0 9 -10 9 -10 18" fill="none" stroke="#5547DC" stroke-width="5"/><circle cx="294" cy="103" r="3.500" fill="#5547DC"/>
      <g transform="rotate(-36 84 158)"><rect x="60" y="147" width="36" height="22" rx="7" fill="#20253C"/><rect x="92" y="150" width="7" height="16" rx="3" fill="#FFC83D"/></g>${B('oops', 14, 112, 72)}
      <circle cx="262" cy="174" r="5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="278" cy="158" r="3" fill="none" stroke="#fff" stroke-width="3"/>`),
    lens: wrap(`<path d="M14 150h292" stroke="#8D97B4" stroke-width="3"/><path d="M160 22q30 78 0 156q-30 -78 0 -156z" fill="#CFE0FF" stroke="#395FE9" stroke-width="4"/>
      <path d="M62 66L160 66L268 176" fill="none" stroke="#FF793F" stroke-width="4"/><path d="M62 66L268 192" fill="none" stroke="#395FE9" stroke-width="3" opacity=".6"/>${B('happy', 16, 60, 96)}
      <g transform="translate(262 150) scale(.5 -.5)">${B('happy', -50, -112, 120)}</g>`).replace('M62 66L268 192', 'M62 66L262 190'),
    slit: wrap(`<path d="M0 80h70M0 100h70M0 120h70" stroke="#FFB08C" stroke-width="5"/><path d="M82 14v52M82 82v36M82 134v52" stroke="#20253C" stroke-width="9"/>
      ${[22, 44, 66, 88, 110].map(r => `<path d="M${86 + r * .5} ${74 - r * .860}A${r} ${r} 0 0 1 ${86 + r * .5} ${74 + r * .860}" fill="none" stroke="#5547DC" stroke-width="3" opacity="${.9 - r / 150}"/><path d="M${86 + r * .5} ${126 - r * .860}A${r} ${r} 0 0 1 ${86 + r * .5} ${126 + r * .860}" fill="none" stroke="#FF793F" stroke-width="3" opacity="${.9 - r / 150}"/>`).join('')}
      <rect x="222" y="14" width="30" height="172" rx="8" fill="#12152A"/>${[34, 67, 100, 133, 166].map(y => `<rect x="224" y="${y - 7}" width="26" height="14" rx="7" fill="#FFB340"/>`).join('')}${B('think', 254, 110, 64)}`),
  };

  /** 密碼任務的房間。每個物件是可以點的按鈕（data-spot） */
  WL.room = () => {
    const spot = (i, x, y, w, h, body) => `<g class="spot" data-spot="${i}" tabindex="0" role="button" aria-label="${WL.lessons[i].vault.spot}"><rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" rx="18"/>${body}<g class="tag" transform="translate(${x + w - 10} ${y + 10})"><circle r="15"/><text y="5.500" text-anchor="middle">${i + 1}</text></g></g>`;
    return `<svg class="room" viewBox="0 0 800 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" stroke-linecap="round" stroke-linejoin="round">
    <rect class="wall" width="800" height="520"/><rect class="floor" y="400" width="800" height="120"/><path class="edge" d="M0 400h800"/>
    <g class="lamp"><path d="M330 0v44" stroke-width="5"/><path d="M286 74q6 -32 44 -32t44 32z"/><circle cx="330" cy="78" r="12" class="bulb"/><path class="beam" d="M290 80L150 400H510L370 80z"/></g>
    <g class="door"><rect x="640" y="130" width="124" height="272" rx="12" class="frame"/><g class="leaf"><rect x="650" y="140" width="104" height="262" rx="8"/><circle cx="736" cy="276" r="7"/><rect x="668" y="160" width="68" height="78" rx="8" class="win"/></g></g>
    <g class="desk"><rect x="40" y="318" width="560" height="18" rx="9"/><path d="M84 336v104M556 336v104" stroke-width="12"/></g>
    <g class="shelf"><rect x="40" y="172" width="230" height="12" rx="6"/></g>
    ${spot(0, 48, 72, 104, 96, '<g fill="none" stroke="#FFB08C" stroke-width="7"><ellipse cx="100" cy="128" rx="36" ry="28"/><ellipse cx="100" cy="124" rx="28" ry="21"/><path d="M134 138q20 12 10 28"/></g>')}
    ${spot(1, 400, 178, 210, 78, '<path d="M414 176v74M598 176v74" stroke="#C9C2F7" stroke-width="8"/><path d="M414 214q18.400 -40 36.800 0t36.800 0 36.800 0 36.800 0 36.800 0" fill="none" stroke="#FFC83D" stroke-width="5"/><path d="M414 214q18.400 40 36.800 0t36.800 0 36.800 0 36.800 0 36.800 0" fill="none" stroke="#FFC83D" stroke-width="2.500" stroke-dasharray="1 7"/>')}
    ${spot(2, 60, 200, 74, 118, '<path d="M80 212v92a10 10 0 0 0 10 10h14a10 10 0 0 0 10 -10v-92" fill="rgba(255,255,255,.18)" stroke="#DCE6FF" stroke-width="5"/><path d="M83 262h28v42a8 8 0 0 1 -8 8h-12a8 8 0 0 1 -8 -8z" fill="#6FA8FF"/>')}
    ${spot(3, 176, 236, 104, 82, '<rect x="190" y="252" width="76" height="62" rx="8" fill="#8FE3DC" opacity=".92"/><path d="M174 306L212 256L250 306" fill="none" stroke="#fff" stroke-width="5"/><path d="M200 262h30" stroke="#fff" stroke-width="3" opacity=".6"/>')}
    ${spot(4, 322, 212, 128, 106, '<path d="M346 316v-30" stroke="#FFF1D6" stroke-width="14"/><path d="M346 274q-10 -14 0 -26q10 12 0 26z" fill="#FFC83D"/><path d="M412 240q20 34 0 68q-20 -34 0 -68z" fill="#BFD3FF" stroke="#fff" stroke-width="3"/><path d="M412 308v8M396 317h32" stroke="#C9C2F7" stroke-width="6"/>').replace('x="322" y="212" width="128"', 'x="322" y="262" width="128"').replace('height="106"', 'height="56"').replace('translate(440 222)', 'translate(440 272)')}
    ${spot(5, 476, 262, 118, 56, '<rect x="488" y="286" width="58" height="20" rx="8" fill="#C9C2F7"/><circle cx="502" cy="296" r="4" fill="#5547DC"/><path d="M548 296h20" stroke="#FF6B4A" stroke-width="5"/><path d="M572 272v16M572 292v8M572 304v12" stroke="#fff" stroke-width="6"/>')}
    <g class="hero-b">${B('oops', 250, 372, 120)}</g><g class="hero-a">${B('joy', 560, 360, 140)}</g></svg>`;
  };
})();
