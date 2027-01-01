"""Build the portable launcher without copying either game or its saved data."""
from pathlib import Path
import base64
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
TYPES = {"webp":"image/webp", "woff2":"font/woff2", "svg":"image/svg+xml", "png":"image/png"}


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def inline_asset(match):
    file = ROOT / match.group()
    mime = TYPES[file.suffix[1:]]
    return f"data:{mime};base64," + base64.b64encode(file.read_bytes()).decode("ascii")


def bundle():
    html = read("index.html")
    html = re.sub(r'  <link rel="(?:apple-touch-icon|manifest|preload)".*?>\n', '', html)
    html = re.sub(r'  <script defer .*?</script>\n', '', html)
    html = re.sub(r'<link rel="stylesheet" href="style\.css(?:\?[^"]*)?">', lambda _: '<style>\n'+read("style.css")+'\n#install {display:none}\n</style>', html)
    script = (read("games.js") + "\n" + read("app.js")).replace("</script", r"<\/script")
    html = html.replace('</body>', '<script>\n'+script+'\n</script>\n</body>')
    html = re.sub(r'assets/[\w.-]+\.(?:webp|png|svg|woff2)', inline_asset, html)
    license_text = read('assets/Pretendard-LICENSE.txt')
    return html.replace('</head>', '<script type="text/plain" id="font-license">\n'+license_text+'\n</script>\n</head>')


if __name__ == '__main__':
    target = Path(sys.argv[1]) if len(sys.argv)>1 else ROOT.parent / 'PlayDock.html'
    target.write_text(bundle(),encoding="utf-8")
    print(target, target.stat().st_size, "bytes")
