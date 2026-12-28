/*
 * mascot.js：吉祥物「波波」，一顆頭上長著小波浪的圓球。
 * WL.bobo('happy') 回傳 SVG 字串；WL.boboImg('happy') 回傳可畫進 canvas 的圖片。
 */
(function () {
  const eye = (x, open) => open
    ? `<ellipse cx="${x}" cy="66" rx="6" ry="7.5" fill="#20253C"/><circle cx="${x + 2}" cy="63" r="2.3" fill="#fff"/>`
    : `<path d="M${x - 7} 67q7 -8 14 0" fill="none" stroke="#20253C" stroke-width="3.5" stroke-linecap="round"/>`;
  const FACE = {
    happy: eye(44, 1) + eye(76, 1) + '<path d="M52 78q8 9 16 0" fill="none" stroke="#20253C" stroke-width="3.5" stroke-linecap="round"/>',
    joy: eye(44, 0) + eye(76, 0) + '<path d="M50 76h20q-1 13 -10 13t-10 -13z" fill="#20253C"/><path d="M55 85q5 -4 10 0q-2 4 -5 4t-5 -4z" fill="#FF793F"/>' +
      '<path d="M103 30l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" fill="#FFC83D"/><path d="M14 44l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" fill="#FFC83D"/>',
    think: eye(46, 1) + eye(78, 1) + '<path d="M36 53q8 -6 15 -2" fill="none" stroke="#20253C" stroke-width="3" stroke-linecap="round"/><circle cx="62" cy="82" r="4" fill="#20253C"/>' +
      '<path d="M98 22c0 -9 14 -9 14 0c0 6 -7 6 -7 12" fill="none" stroke="#FF793F" stroke-width="4" stroke-linecap="round"/><circle cx="105" cy="42" r="2.8" fill="#FF793F"/>',
    wow: '<circle cx="44" cy="65" r="9" fill="#fff"/><circle cx="76" cy="65" r="9" fill="#fff"/><circle cx="44" cy="65" r="4.5" fill="#20253C"/><circle cx="76" cy="65" r="4.5" fill="#20253C"/><ellipse cx="60" cy="85" rx="6" ry="8" fill="#20253C"/>' +
      '<path d="M104 24l-4 14M114 34l-11 9" stroke="#FF793F" stroke-width="4" stroke-linecap="round"/>',
    oops: eye(44, 1) + eye(76, 1) + '<path d="M50 84q5 -7 10 -2t10 -2" fill="none" stroke="#20253C" stroke-width="3.5" stroke-linecap="round"/><path d="M98 38q8 11 0 15q-8 -4 0 -15z" fill="#6FA8FF"/>',
  };
  const NAMES = { happy: '微笑', joy: '開心', think: '思考', wow: '驚訝', oops: '冒汗' };
  WL.bobo = (mood, attr) => `<svg viewBox="0 0 120 120" ${attr || ''} role="img" aria-label="波波${NAMES[mood] || ''}" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="60" cy="113" rx="30" ry="4.5" fill="#20253C" opacity=".12"/>
    <path d="M57 32c-4 -13 6 -25 18 -22c10 3 9 15 1 15c-6 0 -6 -7 -2 -8" fill="none" stroke="#3A2DB0" stroke-width="6.5" stroke-linecap="round"/>
    <path d="M46 104v7M74 104v7" stroke="#3A2DB0" stroke-width="7" stroke-linecap="round"/>
    <defs><radialGradient id="bb" cx=".36" cy=".26" r=".85"><stop offset="0" stop-color="#C5BDFF"/><stop offset=".5" stop-color="#978BF6"/><stop offset="1" stop-color="#6C5DE6"/></radialGradient></defs>
    <path d="M60 28c26 0 42 18 42 41s-16 38 -42 38s-42 -15 -42 -38s16 -41 42 -41z" fill="url(#bb)" stroke="#3A2DB0" stroke-width="2.6"/>
    <path d="M32 50q8 -12 20 -14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="33" cy="79" rx="6.5" ry="4.5" fill="#FF9C8A" opacity=".85"/><ellipse cx="87" cy="79" rx="6.5" ry="4.5" fill="#FF9C8A" opacity=".85"/>
    ${FACE[mood] || FACE.happy}</svg>`;
  const cache = {};
  WL.boboImg = mood => {
    if (!cache[mood]) { const im = cache[mood] = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(WL.bobo(mood, 'width="240" height="240"')); }
    return cache[mood];
  };
  /** 在 canvas 上以「腳底中心」為基準點畫波波 */
  WL.drawBobo = (g, mood, x, y, size, rot, sy) => {
    const im = WL.boboImg(mood); if (!im.complete || !im.naturalWidth) return;
    g.save(); g.translate(x, y); if (rot) g.rotate(rot); if (sy) g.scale(1, sy); g.drawImage(im, -size / 2, -size * .925, size, size); g.restore();
  };
  ['happy', 'joy', 'think', 'wow', 'oops'].forEach(WL.boboImg);
})();
