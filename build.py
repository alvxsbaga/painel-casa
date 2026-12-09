"""Junta src/ num arquivo único: index.html (GitHub Pages) e Painel_Casa.html (PC)."""
import base64, hashlib, pathlib, re

RAIZ = pathlib.Path(__file__).parent
SRC = RAIZ / "src"
PARTES = {"/*CSS*/": "estilo.css", "/*MOTOR*/": "motor.js", "/*APP*/": "app.js"}


def embutir_fontes(css):
    """Troca url("fonte/x.woff2") pelo arquivo em base64: o app funciona sem internet e num arquivo só."""
    def troca(m):
        dados = (RAIZ / m.group(1)).read_bytes()
        return 'url("data:font/woff2;base64,' + base64.b64encode(dados).decode("ascii") + '")'
    return re.sub(r'url\("(fonte/[^"]+\.woff2)"\)', troca, css)


def montar():
    html = (SRC / "index.src.html").read_text(encoding="utf-8")
    for marca, arq in PARTES.items():
        assert html.count(marca) == 1, marca
        texto = (SRC / arq).read_text(encoding="utf-8")
        if arq.endswith(".css"):
            texto = embutir_fontes(texto)
        html = html.replace(marca, texto)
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
