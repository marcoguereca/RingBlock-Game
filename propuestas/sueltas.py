"""Junta cada propuesta en un solo archivo que abre con doble clic (sin servidor).
Uso: python propuestas/sueltas.py <carpeta>   (después de construir las propuestas)"""
import base64, pathlib, re, sys
src = pathlib.Path(__file__).resolve().parent.parent / 'dist' / 'propuestas'
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
MIME = {'.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2'}
data = {f.name: f"data:{MIME[f.suffix]};base64,{base64.b64encode(f.read_bytes()).decode()}" for f in (src / 'assets').iterdir() if f.suffix in MIME}
def inline(text):
    for name, url in data.items():
        text = text.replace('./assets/' + name, url).replace('./' + name, url).replace(name, url)
    return text
css = inline(next((src / 'assets').glob('*.css')).read_text(encoding='utf-8'))
js = inline(next((src / 'assets').glob('main*.js')).read_text(encoding='utf-8')).replace('</script', '<\\/script')
js = js.replace('./index.html', './Empieza aqui.html')
for page in src.glob('*.html'):
    h = page.read_text(encoding='utf-8')
    h = re.sub(r'\s*<script[^>]*></script>', '', h)
    h = re.sub(r'<link rel="stylesheet"[^>]*>', lambda _: f'<style>{css}</style>', h)
    if page.name != 'index.html':
        h = h.replace('</body>', '<script type="module">' + js + '</script></body>')
    (out / ('Empieza aqui.html' if page.name == 'index.html' else page.name)).write_text(inline(h), encoding='utf-8')
