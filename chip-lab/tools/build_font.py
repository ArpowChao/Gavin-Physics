"""改了文字之後執行：python3 tools/build_font.py <NotoSansTC[wght].ttf>。只收錄網頁用到的字。需要 pip install fonttools brotli。字型：Noto Sans TC（SIL OFL，見 fonts/OFL.txt）"""
import re, subprocess, sys, pathlib
root = pathlib.Path(__file__).resolve().parents[1]
text = ''.join(f.read_text('utf-8') for f in [root / 'index.html', *sorted((root / 'js').rglob('*.js'))])
bb = (root / 'breadboard3d.html').read_text('utf-8'); text += ''.join(re.findall(r'[\u3000-\u9fff\uff00-\uffef]', bb))
chars = {c for c in text if ord(c) > 31} | {chr(c) for c in range(32, 127)}
tmp = root / 'fonts/_chars.txt'; tmp.write_text(''.join(sorted(chars)), 'utf-8'); out = root / 'fonts/wl-sans.woff2'
subprocess.run([sys.executable, '-m', 'fontTools.subset', sys.argv[1], f'--text-file={tmp}', '--flavor=woff2', f'--output-file={out}', '--layout-features=kern,palt,tnum,locl'], check=True); tmp.unlink(); print(len(chars), '字', out.stat().st_size // 1024, 'KB')
