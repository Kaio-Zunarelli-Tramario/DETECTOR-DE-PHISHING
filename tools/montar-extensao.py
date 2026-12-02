# Copia o motor do site para a extensão (extensao/isca/) e gera o .zip para instalar.
# Uso: python tools/montar-extensao.py
import os, shutil, zipfile
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dst = os.path.join(root, "extensao", "isca")
os.makedirs(dst, exist_ok=True)
for f in ["knowledge.js", "datasets.js", "corpus-br.js", "engine.js"]:
    shutil.copyfile(os.path.join(root, "js", f), os.path.join(dst, f))
out = os.path.join(root, "extensao", "isca-extensao.zip")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for base, _, files in os.walk(os.path.join(root, "extensao")):
        for f in files:
            p = os.path.join(base, f)
            if f.endswith(".zip") or f == "LEIA-ME.md": continue
            z.write(p, os.path.relpath(p, os.path.join(root, "extensao")))
print("ok:", out)
