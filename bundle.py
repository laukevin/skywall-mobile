from pathlib import Path
from base64 import b64encode

base = Path(__file__).parent
html = (base / "index.html").read_text()
html = html.replace('<link rel="stylesheet" href="arcade.css">', "<style>" + (base / "arcade.css").read_text() + "</style>")
for name, mime in (("lookout.webp", "webp"), ("crest.svg", "svg+xml")):
    html = html.replace(name, "data:image/" + mime + ";base64," + b64encode((base / name).read_bytes()).decode())
for font in ("luck.ttf", "nunito.ttf"):
    html = html.replace(font, "data:font/ttf;base64," + b64encode((base / font).read_bytes()).decode())
for script in ("three.min.js", "journey.js", "scenery.js", "motion.js", "eyes.js", "titan-art.js", "portraits.js", "figures.js", "grin.js", "bend.js", "ink.js", "cup.js", "viewer.js", "tilt.js", "game.js"):
    html = html.replace(f'<script src="{script}"></script>', "<script>" + (base / script).read_text() + "</script>")
licenses = "\n".join(p.read_text() for p in sorted(base.glob("*.LICENSE")))
(base / "Skywall-Rush.html").write_text(html + "\n<!--\n" + licenses + "\n-->")
