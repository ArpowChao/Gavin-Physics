/*
 * mascot.js：吉祥物「水宮鳥」（原創角色）。住在水宮裡的學者鳥：水滴羽冠、金色圓眼鏡、水波紋胸羽。
 * WL.bird('happy') 回傳 SVG 字串；WL.birdImg('happy') 回傳可畫進 canvas 的圖片。
 * 表情：happy 微笑、joy 開心、think 思考、wow 驚訝、oops 冒汗、teach 拿教鞭講解
 */
(function () {
  const INK = '#20253C', LINE = '#2B2A8C', OR = '#FF8A3D';
  const st = (c, w) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  // 眼睛：睜開、笑瞇、看旁邊、睜大
  const open = (x, dx = 0, dy = 0) => `<ellipse cx="${x + dx}" cy="${60 + dy}" rx="6.200" ry="7.400" fill="${INK}"/><circle cx="${x + dx + 2.200}" cy="${57 + dy}" r="2.500" fill="#fff"/><circle cx="${x + dx - 2}" cy="${63 + dy}" r="1.200" fill="#fff" opacity=".8"/>`;
  const smile = x => `<path d="M${x - 7} 62q7 -9 14 0" ${st(INK, 3.800)}/>`;
  const wide = x => `<circle cx="${x}" cy="60" r="5" fill="${INK}"/><circle cx="${x + 1.700}" cy="58" r="1.700" fill="#fff"/>`;
  // 嘴：合起來、張開
  const beak = `<path d="M60 68c5 0 9 3.500 9 6.500c0 3 -5 7.500 -9 7.500s-9 -4.500 -9 -7.500c0 -3 4 -6.500 9 -6.500z" fill="${OR}" stroke="#C4551A" stroke-width="2"/><path d="M52 75q8 4 16 0" ${st('#C4551A', 1.800)}/>`;
  const beakOpen = `<path d="M50.500 76q9.500 -2 19 0q-1 11 -9.500 11t-9.500 -11z" fill="#8E2F2A" stroke="#C4551A" stroke-width="2"/><path d="M55 83q5 -3 10 0q-2 3 -5 3t-5 -3z" fill="#FF9C8A"/><path d="M60 67c6 0 10.500 4 10.500 8.500q-10.500 3 -21 0c0 -4.500 4.500 -8.500 10.500 -8.500z" fill="${OR}" stroke="#C4551A" stroke-width="2"/>`;
  // 翅膀：左右各一片，尖端像小水波
  const wing = 'M0 0c-11 4 -17 14 -15 27c3 1 6 -1 7 -4c0 4 3 7 7 6c0 -3 1 -5 2 -7c7 -6 7 -17 -1 -22z';
  const L = (x, y, r) => `<path transform="translate(${x} ${y}) rotate(${r})" d="${wing}" fill="#4B63E6" stroke="${LINE}" stroke-width="2.400" stroke-linejoin="round"/>`;
  const R = (x, y, r) => `<path transform="translate(${x} ${y}) scale(-1 1) rotate(${r})" d="${wing}" fill="#4B63E6" stroke="${LINE}" stroke-width="2.400" stroke-linejoin="round"/>`;
  const down = L(29, 69, 8) + R(91, 69, 8), sp = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -9l2.600 6.400L9 0l-6.400 2.600L0 9l-2.600 -6.400L-9 0l6.400 -2.600z" fill="#FFC83D"/>`;
  const MOOD = {
    happy: { eyes: open(43) + open(77), beak, wings: down },
    joy: { eyes: smile(43) + smile(77), beak: beakOpen, wings: L(29, 78, 128) + R(91, 78, 128), more: sp(107, 26, 1) + sp(14, 30, .7) },
    think: { eyes: open(43, 2, -2) + open(77, 2, -2), beak, wings: L(29, 69, 8), front: R(98, 99, -128), more: `<path d="M98 19c0 -10 15 -10 15 0c0 7 -7.500 6 -7.500 13" ${st('#FF793F', 4.400)}/><circle cx="105.500" cy="40" r="3" fill="#FF793F"/>` },
    wow: { eyes: wide(43) + wide(77), beak: beakOpen, wings: L(33, 70, 52) + R(87, 70, 52), more: `<path d="M100 22l-4 9M111 31l-9 6M20 22l4 9M9 31l9 6" ${st('#FF793F', 4)}/>` },
    oops: { eyes: open(43, 0, 1) + open(77, 0, 1), beak: beak.replace('q8 4 16 0', 'q4 -3 8 0t8 0'), wings: down, more: '<path d="M103 28q10 13 0 18q-10 -5 0 -18z" fill="#7CC4FF" stroke="#2F6FD0" stroke-width="1.800"/>' },
    teach: { eyes: open(43) + open(77), beak: beakOpen, wings: L(29, 69, 8) + `<path d="M95 80L112 34" ${st('#8A5A2B', 4)}/><circle cx="112.500" cy="32" r="4" fill="#FF793F"/>` + R(90, 80, 112) },
  };
  const NAMES = { happy: '微笑', joy: '開心', think: '思考', wow: '驚訝', oops: '冒汗', teach: '講解' };
  const drop = (x, y, r, k, c) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M0 0C-3 -7 -8.500 -11 -8.500 -17.500a8.500 8.500 0 0 1 17 0C8.500 -11 3 -7 0 0z" fill="${c}" stroke="${LINE}" stroke-width="${2.200 / k}" stroke-linejoin="round"/><path transform="translate(${x} ${y}) rotate(${r}) scale(${k})" d="M-3.500 -19q1 -3.500 4 -4" ${st('#fff', 2)}/>`;
  const crest = drop(47, 32, -34, .72, '#8FE0F2') + drop(73, 32, 34, .72, '#8FE0F2') + drop(60, 30, 0, 1, '#FFD05A');
  const defs = '<defs><radialGradient id="wb" cx=".36" cy=".22" r=".9"><stop offset="0" stop-color="#A9C8FF"/><stop offset=".48" stop-color="#7488F5"/><stop offset="1" stop-color="#5547DC"/></radialGradient></defs>';
  const body = `<path d="M60 26C84 26 99 45 99 69C99 93 83 107 60 107S21 93 21 69C21 45 36 26 60 26z" fill="url(#wb)" stroke="${LINE}" stroke-width="2.600"/>`;
  // 白色臉盤與水波紋胸羽
  const face = `<path d="M60 45C53 37 25 39 25.500 62C26 78 41 82 60 82S94 78 94.500 62C95 39 67 37 60 45z" fill="#fff"/>`;
  const chest = `<path d="M36 90q24 -9 48 0q-6 14 -24 14.500q-18 -.5 -24 -14.500z" fill="#DDF3FB"/><path d="M42 92q4.500 5 9 0q4.500 5 9 0q4.500 5 9 0q4.500 5 9 0M51 98q4.500 4.500 9 0q4.500 4.500 9 0" ${st('#5FB6DE', 2.400)}/>`;
  const cheek = '<ellipse cx="32.500" cy="74" rx="5" ry="3.400" fill="#FF9C8A" opacity=".9"/><ellipse cx="87.500" cy="74" rx="5" ry="3.400" fill="#FF9C8A" opacity=".9"/>';
  const glasses = `<circle cx="43" cy="60" r="13.500" fill="#fff" fill-opacity=".55" stroke="#D99A1C" stroke-width="3"/><circle cx="77" cy="60" r="13.500" fill="#fff" fill-opacity=".55" stroke="#D99A1C" stroke-width="3"/><path d="M56 58q4 -3.500 8 0" ${st('#D99A1C', 3)}/>`;

  WL.bird = (mood, attr) => {
    const m = MOOD[mood] || MOOD.happy;
    return `<svg viewBox="0 0 120 120" ${attr || ''} role="img" aria-label="水宮鳥${NAMES[mood] || ''}" xmlns="http://www.w3.org/2000/svg">${defs}
    <ellipse cx="60" cy="113" rx="30" ry="4.500" fill="${INK}" opacity=".12"/>
    <path d="M48 104v7M42.500 112h11M72 104v7M66.500 112h11" ${st('#E0661F', 4.600)}/>
    ${crest}${body}${m.wings}${chest}${face}${cheek}${glasses}${m.eyes}${m.beak}${m.front || ''}${m.more || ''}</svg>`;
  };
  /** LOGO：圓角方塊裡的水宮鳥大頭 */
  WL.birdLogo = () => `<svg viewBox="0 0 44 44" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${defs}<clipPath id="lg"><rect width="44" height="44" rx="13"/></clipPath><g clip-path="url(#lg)"><rect width="44" height="44" fill="#CBD7FF"/><g transform="translate(-11 -1.500) scale(.55)">${crest}${body}${face}${cheek}${glasses}${MOOD.happy.eyes}${beak}</g></g></svg>`;

  const cache = {};
  WL.birdImg = mood => {
    if (!cache[mood]) { const im = cache[mood] = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(WL.bird(mood, 'width="240" height="240"')); }
    return cache[mood];
  };
  /** 在 canvas 上以「腳底中心」為基準點畫水宮鳥 */
  WL.drawBird = (g, mood, x, y, size, rot, sy) => {
    const im = WL.birdImg(mood); if (!im.complete || !im.naturalWidth) return;
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sy) g.scale(1, sy); g.drawImage(im, -size / 2, -size * .935, size, size); g.restore();
  };
  Object.keys(MOOD).forEach(WL.birdImg);
})();
