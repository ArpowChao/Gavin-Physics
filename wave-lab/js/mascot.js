/*
 * mascot.js：吉祥物「水宮鳥」（原創角色）。平塗、粗線的手繪風：圓滾滾的水藍色小鳥，頭上三根呆毛，胸前一道水波。
 * WL.bird('happy') 回傳 SVG 字串；WL.birdImg('happy') 回傳可畫進 canvas 的圖片。
 * 表情：happy 微笑、joy 開心、think 思考、wow 驚訝、oops 冒汗、teach 拿教鞭講解
 */
(function () {
  const INK = '#2B2C40', BLUE = '#9CCBF2', DEEP = '#6FA9E3', OR = '#FFB23E';
  const st = (w, c) => `fill="none" stroke="${c || INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
  const fl = (c, w) => `fill="${c}" stroke="${INK}" stroke-width="${w || 3.600}" stroke-linecap="round" stroke-linejoin="round"`;
  // 眼睛：豆豆眼、笑瞇、睜大
  const dot = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4.600" ry="5.800" fill="${INK}"/><circle cx="${x + 1.500}" cy="${y - 2.200}" r="1.600" fill="#fff"/>`;
  const smile = x => `<path d="M${x - 6.500} 66q6.500 -8.500 13 0" ${st(3.800)}/>`;
  const big = x => `<ellipse cx="${x}" cy="62" rx="6" ry="7.800" fill="${INK}"/><circle cx="${x + 2}" cy="58.800" r="2.300" fill="#fff"/>`;
  // 嘴：扁扁的小鳥嘴
  const beak = `<path d="M52.500 70.500C55 66.500 65 66.200 67.800 70.300C66 75.500 54.500 75.800 52.500 70.500z" ${fl(OR, 3)}/>`;
  const beakOpen = `<path d="M53 72C54 84 66 84.500 67.500 72z" ${fl('#E8615A', 3)}/><path d="M51.500 71C54 65.500 66 65.200 69 70.800C64 73.500 56 73.800 51.500 71z" ${fl(OR, 3)}/>`;
  const wobble = `<path d="M51.500 72q4 -4.500 8.500 -.8t8.500 -1" ${st(3.400)}/>`;
  // 小翅膀
  const W = { down: ['M24 72C15 76 11 85 14 91C19 93 26 89 29 82', 'M96 71C105 75 109.500 84 106.500 90C101 92.500 94 88 91.500 81'], up: ['M25 77C15 74 8 65 9.500 58C15.500 55.500 25 60 29.500 67', 'M95 77C105 73.500 112 64 110.500 57.500C104.500 55 95 60 90.500 67'], out: ['M25 72C14 70 5 74 4.500 81C9.500 86 21 85 28 80', 'M95 72C106 69.500 115 73.500 115.500 80.500C110.500 85.500 99 85 92 80'], chin: ['M24 72C15 76 11 85 14 91C19 93 26 89 29 82', 'M97 85C89 80.500 78.500 81 75 86.500C78 94 91 97 99.500 91.500z'] };
  const wing = d => `<path d="${d}" ${fl(DEEP)}/>`;
  const spark = (x, y, k) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 -8v5M0 3v5M-8 0h5M3 0h5" ${st(3.400, '#FFB23E')}/>`;
  const MOOD = {
    happy: { eyes: dot(42, 63) + dot(78, 63), beak, wings: 'down' },
    joy: { eyes: smile(41) + smile(79), beak: beakOpen, wings: 'up', more: spark(104, 30, 1) + spark(17, 34, .8) },
    think: { eyes: dot(44, 60) + dot(80, 60) + `<path d="M36 49q6 -4 11 -1" ${st(3)}/>`, beak, wings: 'chin', more: `<path d="M97 20c0 -9.500 14.500 -9.500 14 .3c-.3 6.500 -7 6 -7 12" ${st(4.200, '#FF793F')}/><circle cx="104" cy="40" r="2.800" fill="#FF793F"/>` },
    wow: { eyes: big(41) + big(79), beak: beakOpen, wings: 'out', more: `<path d="M99 25l-4 8M110 35l-8 5M21 25l4 8M10 35l8 5" ${st(4, '#FF793F')}/>` },
    oops: { eyes: dot(42, 64) + dot(78, 64) + `<path d="M35 52l9 -3M85 52l-9 -3" ${st(3)}/>`, beak: wobble, wings: 'down', more: '<path d="M103 28c5 7 7 10 6.500 14c-.6 5 -8 6 -10.500 1.500c-2 -4 1 -9 4 -15.500z" ' + fl('#BFE4FF', 3) + '/>' },
    teach: { eyes: dot(42, 63) + dot(78, 63), beak: beakOpen, wings: 'up', stick: `<path d="M106 66L113 28" ${st(7.400)}/><path d="M106 66L113 28" ${st(2.600, '#F3C98B')}/><circle cx="113.300" cy="26" r="4" ${fl('#FF793F', 2.600)}/>` },
  };
  const NAMES = { happy: '微笑', joy: '開心', think: '思考', wow: '驚訝', oops: '冒汗', teach: '講解' };
  // 三根呆毛
  const crest = `<path d="M53 34C47 28 40 25.500 33.500 27C29.500 27.500 29 22.500 33 20.500C41 17 51 22 56.500 32" ${fl(DEEP)}/><path d="M66 33.500C71 27 78 25.500 84.500 28C88.500 29 90 24 86.500 21.500C78 16.500 68 20.500 63 32" ${fl(DEEP)}/><path d="M55.500 33C53 23 55 13.500 61.500 7C65 4 70 7.500 68 11.500C65 18 64 25 65.500 33" ${fl(DEEP)}/>`;
  const body = `<path d="M60.500 31C80 30.500 93 42 97 58C101.500 77 97 93 84 101C73 107.500 47 108 36 101.500C22.500 93.500 18.500 77 23.500 58C27.500 42.500 41 31.500 60.500 31z" ${fl(BLUE)}/>`;
  const face = '<path d="M60 47C70 40 88 44 91 60C93.500 74 85 80 85 88C84 98 73 101.500 60 101.500S36 98 35 88C35 80 26.500 74 29 60C32 44 50 40 60 47z" fill="#fff"/>';
  const wave = `<path d="M47 91q4.300 -5 8.600 0t8.600 0 8.600 0" ${st(3, DEEP)}/>`;
  const cheek = '<ellipse cx="33" cy="74.500" rx="5.200" ry="4" fill="#FFB3A7"/><ellipse cx="87" cy="74.500" rx="5.200" ry="4" fill="#FFB3A7"/>';

  WL.bird = (mood, attr) => {
    const m = MOOD[mood] || MOOD.happy, w = W[m.wings];
    return `<svg viewBox="0 0 120 120" ${attr || ''} role="img" aria-label="水宮鳥${NAMES[mood] || ''}" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="60" cy="113" rx="29" ry="4" fill="${INK}" opacity=".12"/>
    <path d="M49 103v8.500M44 112h9M71 103v8.500M67 112h9" ${st(4, '#E88A1A')}/>
    ${m.stick || ''}${crest}${m.wings === 'chin' ? '' : wing(w[1])}${wing(w[0])}${body}${face}${wave}${cheek}${m.eyes}${m.beak}${m.wings === 'chin' ? wing(w[1]) : ''}${m.more || ''}</svg>`;
  };
  /** LOGO：圓角方塊裡的水宮鳥大頭 */
  WL.birdLogo = () => `<svg viewBox="0 0 44 44" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><clipPath id="lg"><rect width="44" height="44" rx="13"/></clipPath><g clip-path="url(#lg)"><rect width="44" height="44" fill="#FFE1A8"/><g transform="translate(-9.200 .4) scale(.52)">${crest}${body}${face}${cheek}${MOOD.happy.eyes}${beak}</g></g></svg>`;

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
