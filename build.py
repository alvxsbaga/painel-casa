"""Junta src/ num arquivo único: index.html (GitHub Pages) e Painel_Casa.html (PC)."""
import hashlib, pathlib, re

RAIZ = pathlib.Path(__file__).parent
SRC = RAIZ / "src"
PARTES = {"/*CSS*/": "estilo.css", "/*MOTOR*/": "motor.js", "/*APP*/": "app.js"}


def montar():
    html = (SRC / "index.src.html").read_text(encoding="utf-8")
    for marca, arq in PARTES.items():
        assert html.count(marca) == 1, marca
        html = html.replace(marca, (SRC / arq).read_text(encoding="utf-8"))
    versao = hashlib.sha1(html.encode("utf-8")).hexdigest()[:8]
    html = html.replace("__VERSAO__", versao)
    return html, versao


def main():
    html, versao = montar()
    for nome in ("index.html", "Painel_Casa.html"):
        (RAIZ / nome).write_text(html, encoding="utf-8", newline="\n")
    sw = RAIZ / "sw.js"
    if sw.exists():
        t = sw.read_text(encoding="utf-8")
        t = re.sub(r"const VERSAO = '[^']*';", "const VERSAO = '" + versao + "';", t)
        sw.write_text(t, encoding="utf-8", newline="\n")
    print("ok:", len(html.encode("utf-8")), "bytes, versão", versao)


if __name__ == "__main__":
    main()
