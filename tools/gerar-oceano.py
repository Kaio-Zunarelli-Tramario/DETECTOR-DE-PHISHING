"""Gera as ilustrações do tema "fundo do mar" do ISCA (SVG, sem dependências).

Gera o recife (bordas da tela), o cardume (silhuetas) e o escudo com peixe
(símbolo do ISCA).

Uso:  python -I tools/gerar-oceano.py
"""
import math
import os
import random

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "oceano")
os.makedirs(OUT, exist_ok=True)


def save(name, body, vb, extra=""):
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" {extra}>{body}</svg>\n'
    with open(os.path.join(OUT, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(svg)


def f(x):
    s = f"{x:.1f}"
    return s[:-2] if s.endswith(".0") else s


# --------------------------------------------------------------------------- Escudo
escudo = """
<defs>
<linearGradient id="s1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fd0ff"/><stop offset="1" stop-color="#0a6fd6"/></linearGradient>
<linearGradient id="s2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a8fff"/><stop offset="1" stop-color="#063f99"/></linearGradient>
</defs>
<path d="M60 4l50 18v42c0 34-22 58-50 70C32 122 10 98 10 64V22z" fill="url(#s1)"/>
<path d="M60 14l41 15v35c0 28-18 49-41 59-23-10-41-31-41-59V29z" fill="url(#s2)" stroke="#9fe6ff" stroke-width="2.5"/>
<path d="M22 36c10-6 24-10 38-12" fill="none" stroke="#bff0ff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
<path d="M30 70c10-16 34-22 52-8l12-10-3 18 3 18-12-10c-18 14-42 8-52-8z" fill="#ffffff"/>
<circle cx="44" cy="66" r="4" fill="#0a4fb0"/>
<path d="M58 60q4 10 0 20" fill="none" stroke="#9fd8ff" stroke-width="3" stroke-linecap="round"/>
"""
save("escudo.svg", escudo, "0 0 120 136")

# --------------------------------------------------------------------------- Cardume
fish = []
rnd = random.Random(7)
for i in range(9):
    x, y, s = 20 + i * 26 + rnd.uniform(-6, 6), 30 + rnd.uniform(-22, 40), rnd.uniform(0.6, 1.1)
    fish.append(
        f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})"><ellipse cx="0" cy="0" rx="16" ry="7"/><path d="M-13 0l-11-8v16z"/></g>'
    )
save("cardume.svg", f'<g fill="#06306e" fill-opacity=".55">{"".join(fish)}</g>', "-30 -10 300 120")

# --------------------------------------------------------------------------- Recife
rnd = random.Random(42)
W, H = 1600, 420
parts = []


def branch(x, y, ang, ln, w, depth, col):
    if depth == 0 or ln < 8:
        return
    x2 = x + ln * math.cos(ang)
    y2 = y + ln * math.sin(ang)
    cxp = (x + x2) / 2 + rnd.uniform(-8, 8)
    cyp = (y + y2) / 2 + rnd.uniform(-8, 8)
    parts.append(f'<path d="M{f(x)} {f(y)}Q{f(cxp)} {f(cyp)} {f(x2)} {f(y2)}" stroke="{col}" stroke-width="{f(w)}"/>')
    for _ in range(2 if depth > 1 else 1):
        branch(x2, y2, ang + rnd.uniform(-0.65, 0.65), ln * rnd.uniform(0.6, 0.8), max(4, w * 0.72), depth - 1, col)


rocks = []
for x in range(-40, W + 80, 150):
    rx, ry = rnd.uniform(70, 130), rnd.uniform(28, 55)
    rocks.append(f'<ellipse cx="{f(x + rnd.uniform(-30, 30))}" cy="{f(H - 40)}" rx="{f(rx)}" ry="{f(ry)}"/>')

CORAL = ["#ff5fa2", "#a768ff", "#ff8a3d", "#ff4f6d", "#ffb84d", "#e05cff", "#4fd1c5"]
for x in list(range(10, 470, 42)) + list(range(1130, W + 20, 42)) + list(range(540, 1080, 120)):
    col = rnd.choice(CORAL)
    edge = 1 - min(1, min(x, W - x) / 470)
    tall = 0.55 if 470 < x < 1130 else 1.0 + edge * 0.9
    branch(x + rnd.uniform(-20, 20), H - 30, -math.pi / 2 + rnd.uniform(-0.35, 0.35), rnd.uniform(45, 75) * tall, 14 * tall + 4, 5, col)
coral = "".join(parts)
parts.clear()

fans = []
for x in [210, 1330, 760]:
    col = rnd.choice(["#c86bff", "#ff7aa8", "#ff9f43"])
    lines = []
    for k in range(-6, 7):
        a = -math.pi / 2 + k * 0.13
        lines.append(f"M{x} {H - 40}L{f(x + 110 * math.cos(a))} {f(H - 40 + 110 * math.sin(a))}")
    fans.append(f'<path d="{"".join(lines)}" stroke="{col}" stroke-width="4" opacity=".85"/>')
    fans.append(f'<path d="M{x - 70} {H - 120}Q{x} {H - 175} {x + 70} {H - 120}" stroke="{col}" stroke-width="5" fill="none" opacity=".7"/>')

weeds = []
for x in list(range(80, W, 115)):
    h = rnd.uniform(110, 230) if (x < 470 or x > 1130) else rnd.uniform(70, 130)
    d = f"M{x} {H - 20}"
    y = H - 20
    side = 1
    while y > H - 20 - h:
        d += f"q{side * 16} -18 0 -36"
        y -= 36
        side *= -1
    weeds.append(f'<path class="w{rnd.randint(1, 3)}" style="transform-origin:{x}px {H - 20}px" d="{d}"/>')

sponges = []
for x in [470, 1080, 1460]:
    for k in range(3):
        hh = rnd.uniform(40, 80)
        xx = x + k * 26
        sponges.append(f'<rect x="{f(xx)}" y="{f(H - 40 - hh)}" width="22" height="{f(hh)}" rx="11" fill="#ffb84d" stroke="#c97a12" stroke-width="3"/><ellipse cx="{f(xx + 11)}" cy="{f(H - 40 - hh + 6)}" rx="6" ry="3" fill="#7a3b0c" opacity=".6"/>')

recife = f"""
<style>
.wd path{{animation:sway 6s ease-in-out infinite alternate}}
.wd .w2{{animation-duration:7.5s}}.wd .w3{{animation-duration:9s;animation-delay:-2s}}
@keyframes sway{{from{{transform:rotate(-4deg)}}to{{transform:rotate(4deg)}}}}
@media (prefers-reduced-motion:reduce){{.wd path{{animation:none}}}}
</style>
<defs><linearGradient id="sand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d4a0"/><stop offset="1" stop-color="#b8935a"/></linearGradient></defs>
<g class="wd" fill="none" stroke="#2fbf71" stroke-width="10" stroke-linecap="round" opacity=".9">{''.join(weeds)}</g>
<g fill="#24306e" opacity=".95">{''.join(rocks)}</g>
<g fill="none" stroke-linecap="round">{''.join(fans)}</g>
<g fill="none" stroke-linecap="round">{coral}</g>
{''.join(sponges)}
<path d="M0 {H - 34}Q200 {H - 58} 400 {H - 36}T800 {H - 34}T1200 {H - 38}T1600 {H - 32}V{H}H0z" fill="url(#sand)"/>
<g fill="#cdb27c">{''.join(f'<circle cx="{rnd.randint(0, W)}" cy="{rnd.randint(H - 26, H - 4)}" r="{rnd.uniform(1.5, 3.5):.1f}"/>' for _ in range(60))}</g>
<g>{''.join(f'<path d="M{x} {H - 30}l7-14 7 14-7 4z" fill="#ff7aa8" stroke="#c2185b" stroke-width="2"/>' for x in [320, 900, 1240])}</g>
"""
save("recife.svg", recife, f"0 0 {W} {H}", 'preserveAspectRatio="xMidYMax slice"')
print("ok:", sorted(os.listdir(OUT)))
