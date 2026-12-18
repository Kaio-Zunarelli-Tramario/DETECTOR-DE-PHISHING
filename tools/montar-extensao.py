# Copia o motor do site para a extensão (extensao/isca/) e gera o .zip que o site oferece para baixar
# (Configurações → Extensão). O .zip é sempre igual para o mesmo conteúdo (ordem e data fixas), então
# só muda no git quando a extensão muda de verdade.
# Uso: python tools/montar-extensao.py
import os, shutil, zipfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ext = os.path.join(root, "extensao")
dst = os.path.join(ext, "isca")
os.makedirs(dst, exist_ok=True)
for f in ["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "links.js"]:
    shutil.copyfile(os.path.join(root, "js", f), os.path.join(dst, f))
arquivos = []
for base, _, files in os.walk(ext):
    for f in files:
        if f.endswith(".zip") or f == "LEIA-ME.md": continue
        p = os.path.join(base, f)
        arquivos.append((os.path.relpath(p, ext).replace(os.sep, "/"), p))
arquivos.sort()
out = os.path.join(ext, "isca-extensao.zip")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for nome, p in arquivos:
        info = zipfile.ZipInfo(nome, date_time=(2026, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        with open(p, "rb") as fh: dados = fh.read()
        if nome.endswith((".js", ".json", ".html", ".css")): dados = dados.replace(b"\r\n", b"\n")  # igual no Windows e no GitHub
        z.writestr(info, dados)
print("ok:", out, len(arquivos), "arquivos")
