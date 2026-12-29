"""更新程式後執行：
1. 依 js/files.txt 的順序，把各實驗室的程式合併成一個 app.js（檔案少，網路不順時比較不會開不起來）
2. 替 index.html 裡的 js、css、svg 網址加上版本號，讓瀏覽器不會拿到舊的快取
用法：python3 wave-lab/tools/stamp.py"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parents[2]
for lab in ('wave-lab', 'core-lab'):
    page = root / lab / 'index.html'
    names = (page.parent / 'js/files.txt').read_text(encoding='utf-8').split()
    code = '/* 自動產生，請勿直接修改：改 js/ 裡的檔案後執行 wave-lab/tools/stamp.py */\n' + ''.join(f'/* {n} */\n' + (page.parent / n).read_text(encoding='utf-8').rstrip() + '\n;\n' for n in names)
    (page.parent / 'app.js').write_text(code, encoding='utf-8', newline='\n')
    def stamp(m):
        f = (page.parent / m[3]).resolve()
        if not f.exists() or f.parent.name in ('practice', 'data'):   # 原網站的檔案維持原網址
            return m[0]
        return f'{m[1]}{m[2]}{m[3]}?v={hashlib.md5(f.read_bytes()).hexdigest()[:8]}{m[2]}'
    html = page.read_text(encoding='utf-8')
    new = re.sub(r"""(src=|href=|\[)(["'])([^"'?#:]+\.(?:js|css|svg))(?:\?v=\w+)?\2""", stamp, html)
    page.write_text(new, encoding='utf-8', newline='\n'); print(lab, len(names), '個程式檔合併，', len(code) // 1024, 'KB')
