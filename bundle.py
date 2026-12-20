import re
from pathlib import Path
from base64 import b64encode

base = Path(__file__).parent
html = (base / "index.html").read_text()
html, stylesheet_count = re.subn(
    r'<link\b(?=[^>]*\brel="stylesheet")(?=[^>]*\bhref="arcade.css")[^>]*>',
    "<style>" + (base / "arcade.css").read_text() + "</style>",
    html,
)
if stylesheet_count != 1:
    raise ValueError("Expected exactly one arcade.css stylesheet link")
for name, mime in (("lookout.webp", "webp"), ("crest.svg", "svg+xml"),
                   ("art/reiner/reiner-character.webp", "webp"),
                   ("art/reiner/reiner-portrait.webp", "webp")):
    html = html.replace(name, "data:image/" + mime + ";base64," + b64encode((base / name).read_bytes()).decode())
for font in ("luck.ttf", "nunito.ttf"):
    html = html.replace(font, "data:font/ttf;base64," + b64encode((base / font).read_bytes()).decode())
for script in ("three.min.js", "journey.js", "scenery.js", "motion.js", "eyes.js", "titan-art.js", "portraits.js", "figures.js", "grin.js", "bend.js", "ink.js", "cup.js", "viewer.js", "reiner-sprite.js", "tilt.js", "game.js"):
    html = html.replace(f'<script src="{script}"></script>', "<script>" + (base / script).read_text() + "</script>")
licenses = "\n".join(p.read_text() for p in sorted(base.glob("*.LICENSE")))
(base / "Skywall-Rush.html").write_text(html + "\n<!--\n" + licenses + "\n-->")
