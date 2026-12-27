"""Foto do Top da semana: recorta em quadrado, reduz para 192 px e tira os dados escondidos (local, câmera, data).
Uso: python tools/foto-top.py foto.jpg nome-curto   ->  assets/top/nome-curto.webp
Só use a foto que a própria pessoa deixou publicar: o arquivo fica público no site. Precisa do Pillow (pip install pillow)."""
import re, sys
from pathlib import Path
from PIL import Image, ImageOps

if len(sys.argv) != 3 or not re.fullmatch(r"[a-z0-9-]{1,40}", sys.argv[2]):
    sys.exit("Uso: python tools/foto-top.py foto.jpg nome-curto (só letras minúsculas sem acento, números e hífen)")
saida = Path(__file__).resolve().parent.parent / "assets" / "top" / (sys.argv[2] + ".webp")
with Image.open(sys.argv[1]) as im:
    im = ImageOps.exif_transpose(im).convert("RGB")
    im = ImageOps.fit(im, (192, 192), Image.LANCZOS, centering=(0.5, 0.4))  # o rosto costuma ficar um pouco acima do meio
    limpa = Image.new("RGB", im.size); limpa.paste(im)  # imagem nova: nada escondido vai junto
    saida.parent.mkdir(parents=True, exist_ok=True)
    limpa.save(saida, "WEBP", quality=86)
print(f'{saida.name}: {saida.stat().st_size // 1024} KB. Na linha da pessoa: foto: "assets/top/{saida.name}"')
