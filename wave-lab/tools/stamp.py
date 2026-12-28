"""更新程式後執行：把兩個實驗室 index.html 裡的 js、css 網址加上版本號，讓瀏覽器不會拿到舊的快取。
用法：python3 wave-lab/tools/stamp.py"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parents[2]
for lab in ('wave-lab', 'core-lab'):
    page = root / lab / 'index.html'
    def stamp(m):
        f = (page.parent / m[2]).resolve()
        if not f.exists() or f.parent.name in ('practice', 'data'):   # 原網站的檔案維持原網址
            return m[0]
        return f'{m[1]}"{m[2]}?v={hashlib.md5(f.read_bytes()).hexdigest()[:8]}"'
    html = page.read_text(encoding='utf-8')
    new = re.sub(r'(src=|href=)"([^"?#:]+\.(?:js|css|svg))(?:\?v=\w+)?"', stamp, html)
    page.write_text(new, encoding='utf-8', newline='\n'); print(lab, new.count('?v='), '個檔案')
