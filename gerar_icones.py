"""Desenha os ícones do app (casa em traço branco sobre fundo tinta, com um ponto verde)."""
from PIL import Image, ImageDraw

TINTA, BRANCO, VERDE = (17, 17, 20), (255, 255, 255), (61, 214, 140)


def icone(tam):
    s = 4 * tam
    im = Image.new("RGB", (s, s), TINTA)
    d = ImageDraw.Draw(im)
    u = s / 100
    w = round(7 * u)
    casa = [(26 * u, 50 * u), (50 * u, 28 * u), (74 * u, 50 * u)]
    d.line(casa, fill=BRANCO, width=w, joint="curve")
    d.line([(32 * u, 46 * u), (32 * u, 74 * u), (68 * u, 74 * u), (68 * u, 46 * u)], fill=BRANCO, width=w, joint="curve")
    for (x, y) in [casa[0], casa[2], (32 * u, 74 * u), (68 * u, 74 * u)]:
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=BRANCO)
    r = 7 * u
    d.ellipse([50 * u - r, 60 * u - r, 50 * u + r, 60 * u + r], fill=VERDE)
    return im.resize((tam, tam), Image.LANCZOS)


for t in (180, 512):
    icone(t).save(f"icone-{t}.png", optimize=True)
print("ok")
