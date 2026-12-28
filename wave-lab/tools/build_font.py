#!/usr/bin/env python3
"""
重做字型子集：只收錄網頁用到的字，檔案才小。改了文字或題目之後執行一次。
  python3 wave-lab/tools/build_font.py <NotoSansTC[wght].ttf>
字型：Noto Sans TC（思源黑體），SIL Open Font License，見 fonts/OFL.txt。
需要 pip install fonttools brotli
"""
import re, subprocess, sys, pathlib
root = pathlib.Path(__file__).resolve().parents[1]
files = [root / 'index.html', *sorted((root / 'js').rglob('*.js')),
         root.parent / 'wave-optics/data/questionBank.js', root.parent / 'wave-optics/data/learningGuide.js',
         # 高一物理實驗室共用同一份字型
         root.parent / 'core-lab/index.html', *sorted((root.parent / 'core-lab/js').rglob('*.js')), root.parent / 'gsat/data/questionBank.js']
text = ''.join(f.read_text('utf-8') for f in files)
chars = set(re.findall(r'[^\x00-\x1f]', text)) | {chr(c) for c in range(32, 127)} | set('λθμΔδℓπ∝×⇒→≥≤≈·…°±≠−√—“”「」『』')
out = root / 'fonts/wl-sans.woff2'
tmp = root / 'fonts/_chars.txt'
tmp.write_text(''.join(sorted(chars)), 'utf-8')
subprocess.run([sys.executable, '-m', 'fontTools.subset', sys.argv[1], f'--text-file={tmp}', '--flavor=woff2', f'--output-file={out}', '--layout-features=kern,palt,tnum,locl'], check=True)
tmp.unlink()
print(len(chars), '字', out.stat().st_size // 1024, 'KB')
