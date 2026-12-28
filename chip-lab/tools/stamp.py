"""改了 js 或 css 之後執行：python3 tools/stamp.py。替 index.html 裡的網址加上版本號，瀏覽器才不會新舊檔案混著用。"""
import hashlib, pathlib, re
root = pathlib.Path(__file__).resolve().parents[1]; page = root / 'index.html'
def stamp(m): return f'{m[1]}"{m[2]}?v={hashlib.md5((root / m[2]).read_bytes()).hexdigest()[:8]}"'
new = re.sub(r'(src=|href=)"([^"?#:]+\.(?:js|css|svg))(?:\?v=\w+)?"', stamp, page.read_text('utf-8'))
page.write_text(new, 'utf-8', newline='\n'); print(new.count('?v='), '個檔案')
