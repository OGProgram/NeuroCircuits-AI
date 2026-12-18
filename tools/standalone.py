"""Bundle the working static app as one offline HTML file. Python 3.9+, no packages."""
from pathlib import Path
import sys
import base64
import re

source = Path(__file__).resolve().parents[1] / 'docs'


def read(asset):
    return (source / asset).read_text(encoding='utf-8')


def embed(asset, mime):
    encoded = base64.b64encode((source / asset).read_bytes()).decode('ascii')
    return f'data:{mime};base64,{encoded}'


def make_html():
    html = read('index.html')
    scripts = re.findall(r'<script src="([a-z-]+\.js)" defer></script>', html)
    assert scripts == ['data.js', 'analysis.js', 'app.js']
    for script in scripts:
        html = html.replace(f'<script src="{script}" defer></script>', '')
    css = read('style.css')
    for font in ['DMSans_400Regular.ttf', 'DMSans_700Bold.ttf']:
        path = 'assets/' + font
        css = css.replace(path, embed(path, 'font/ttf'))
    license_text = read('assets/OFL.txt').replace('--', '==')
    html = html.replace('<link rel="stylesheet" href="style.css">',
                        f'<!-- DM Sans font license\n{license_text}\n-->\n<style>{css}</style>')
    html = html.replace('assets/mark.svg', embed('assets/mark.svg', 'image/svg+xml'))
    bundled = '\n'.join('<script>\n'+read(name)+'\n</script>' for name in scripts)
    html = html.replace('</body>', bundled+'\n</body>')
    html = html.replace('assets/brain.png', embed('assets/brain.png', 'image/png'))
    assert 'assets/' not in html and '<script src=' not in html
    return html


if __name__ == '__main__':
    destination = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('NeuroCircuits_AI.html')
    if destination.resolve() == (source / 'index.html').resolve():
        raise SystemExit('Choose a destination outside the source HTML.')
    destination.write_text(make_html(), encoding='utf-8')
    print(f'Wrote {destination} ({destination.stat().st_size:,} bytes)')
