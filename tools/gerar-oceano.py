"""Gera as ilustrações do tema "fundo do mar" do ISCA (SVG, sem dependências).

Personagens ORIGINAIS do ISCA:
  - Baiacu  (guarda do site; incha quando o risco é alto)
  - Lupa    (cavalo-marinho detetive, com lupa)
  - Pólux   (polvo do assistente local, com fone)
Também gera o recife, o cardume e o escudo com peixe.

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


# ----------------------------------------------------------------------------- Baiacu
def baiacu(alert=False):
    cx, cy, r = 112, 100, (72 if alert else 64)
    n, ln = (28, 17) if alert else (16, 8)
    spikes = []
    for i in range(n):
        a = -math.pi + (i + 0.5) * (2 * math.pi / n)
        # sem espinhos no lugar dos olhos (frente, à direita)
        if -0.55 < a < 0.35:
            continue
        w = 0.11 if alert else 0.13
        p1 = (cx + r * math.cos(a - w), cy + r * math.sin(a - w))
        p2 = (cx + (r + ln) * math.cos(a), cy + (r + ln) * math.sin(a))
        p3 = (cx + r * math.cos(a + w), cy + r * math.sin(a + w))
        spikes.append(f'<path d="M{f(p1[0])} {f(p1[1])}L{f(p2[0])} {f(p2[1])}L{f(p3[0])} {f(p3[1])}Z"/>')
    eyes_y = cy - (20 if alert else 16)
    if alert:
        mouth = f'<ellipse cx="{cx + 44}" cy="{cy + 22}" rx="8" ry="10" fill="#7a3b0c"/><ellipse cx="{cx + 44}" cy="{cy + 25}" rx="4.5" ry="4" fill="#ff8a8a"/>'
        pupil_r, brow = 6, (
            f'<path d="M{cx + 4} {eyes_y - 26}l20 8M{cx + 64} {eyes_y - 22}l-18 8" stroke="#7a3b0c" stroke-width="4.5" stroke-linecap="round"/>'
        )
        drop = f'<path d="M{cx - 30} {cy - 70}q-9 14 0 20q9-6 0-20z" fill="#7fd6ff" stroke="#3aa0e0" stroke-width="2"/>'
    else:
        mouth = f'<path d="M{cx + 30} {cy + 18}q14 13 28 0" fill="none" stroke="#7a3b0c" stroke-width="4" stroke-linecap="round"/>'
        pupil_r, brow, drop = 8.5, "", ""
    body = f"""
<defs>
<radialGradient id="bb" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#fff6b8"/><stop offset=".5" stop-color="#ffd23f"/><stop offset="1" stop-color="#f0941c"/></radialGradient>
<radialGradient id="be" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dce8f4"/></radialGradient>
</defs>
<path d="M{cx - r + 8} {cy}L{cx - r - 34} {cy - 34}Q{cx - r - 44} {cy} {cx - r - 34} {cy + 34}Z" fill="#f7b733" stroke="#c97a12" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M{cx - r - 30} {cy - 24}l10 24-10 24" fill="none" stroke="#e08f18" stroke-width="3" stroke-linecap="round"/>
<g fill="#f2a41f" stroke="#c97a12" stroke-width="2.5" stroke-linejoin="round">{''.join(spikes)}</g>
<path d="M{cx - 22} {cy - r + 6}q18-26 44-6" fill="#f7b733" stroke="#c97a12" stroke-width="3.5" stroke-linejoin="round"/>
<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#bb)" stroke="#c97a12" stroke-width="4"/>
<ellipse cx="{cx + 10}" cy="{cy + r * 0.45}" rx="{r * 0.72}" ry="{r * 0.4}" fill="#fff5cc" opacity=".85"/>
<g fill="#c97a12" opacity=".5"><circle cx="{cx - 30}" cy="{cy - 30}" r="5"/><circle cx="{cx - 12}" cy="{cy - 44}" r="4"/><circle cx="{cx - 40}" cy="{cy - 8}" r="4"/><circle cx="{cx + 8}" cy="{cy - 52}" r="3.5"/><circle cx="{cx - 22}" cy="{cy - 12}" r="3"/></g>
<ellipse cx="{cx - 16}" cy="{cy + 16}" rx="16" ry="10" transform="rotate(-25 {cx - 16} {cy + 16})" fill="#f7b733" stroke="#c97a12" stroke-width="3"/>
<ellipse cx="{cx + 6}" cy="{cy + 12}" rx="11" ry="7" fill="#ff8a8a" opacity=".45"/>
<ellipse cx="{cx + 64}" cy="{cy + 10}" rx="8" ry="6" fill="#ff8a8a" opacity=".45"/>
<circle cx="{cx + 22}" cy="{eyes_y}" r="20" fill="url(#be)" stroke="#7a3b0c" stroke-width="3"/>
<circle cx="{cx + 56}" cy="{eyes_y + 3}" r="16" fill="url(#be)" stroke="#7a3b0c" stroke-width="3"/>
<circle cx="{cx + 27}" cy="{eyes_y + 2}" r="{pupil_r + 1}" fill="#14213d"/><circle cx="{cx + 60}" cy="{eyes_y + 5}" r="{pupil_r}" fill="#14213d"/>
<circle cx="{cx + 30}" cy="{eyes_y - 3}" r="3.6" fill="#fff"/><circle cx="{cx + 63}" cy="{eyes_y}" r="3" fill="#fff"/>
{brow}{mouth}{drop}
"""
    return body


save("baiacu.svg", baiacu(False), "0 0 230 190")
save("baiacu-alerta.svg", baiacu(True), "0 0 230 190")

# ----------------------------------------------------------------------- Cavalo-marinho
cavalo = """
<defs>
<linearGradient id="ct" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5ff0de"/><stop offset="1" stop-color="#16a8b8"/></linearGradient>
<radialGradient id="ce" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dce8f4"/></radialGradient>
</defs>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <path d="M120 150c-4 34-34 44-28 72 4 20 28 22 34 8 5-12-8-20-16-12" stroke="#0e7f8c" stroke-width="30"/>
  <path d="M120 150c-4 34-34 44-28 72 4 20 28 22 34 8 5-12-8-20-16-12" stroke="url(#ct)" stroke-width="22"/>
  <path d="M112 74c30 22 40 58 8 84" stroke="#0e7f8c" stroke-width="56"/>
  <path d="M112 74c30 22 40 58 8 84" stroke="url(#ct)" stroke-width="48"/>
  <path d="M112 100c8 4 14 2 18-2M114 116c8 4 16 2 20-2M112 132c8 3 14 1 18-3M108 148c7 2 12 0 15-4" stroke="#b8fff4" stroke-width="3.5" opacity=".8"/>
</g>
<path d="M146 92c26 6 34 34 18 54-6-14-12-30-28-38z" fill="#9ff6ff" stroke="#0e7f8c" stroke-width="3" opacity=".9"/>
<path d="M150 100l8 32M156 98l10 26M146 104l4 30" stroke="#38c7d6" stroke-width="2" stroke-linecap="round"/>
<path d="M78 66L36 58q-10 6-2 16l44 6z" fill="url(#ct)" stroke="#0e7f8c" stroke-width="4" stroke-linejoin="round"/>
<ellipse cx="100" cy="60" rx="36" ry="32" fill="url(#ct)" stroke="#0e7f8c" stroke-width="4"/>
<path d="M96 30l4-14 8 12 8-12 2 16" fill="#ffd23f" stroke="#c97a12" stroke-width="3" stroke-linejoin="round"/>
<ellipse cx="116" cy="74" rx="8" ry="5.5" fill="#ff8aa8" opacity=".55"/>
<circle cx="104" cy="54" r="15" fill="url(#ce)" stroke="#0b4f5a" stroke-width="3"/>
<circle cx="100" cy="56" r="8" fill="#14213d"/><circle cx="97" cy="52" r="3.2" fill="#fff"/>
<path d="M90 36q12-8 26 0" fill="none" stroke="#0b4f5a" stroke-width="4" stroke-linecap="round"/>
<path d="M76 80q8 6 18 2" fill="none" stroke="#0b4f5a" stroke-width="3.5" stroke-linecap="round"/>
<path d="M92 124q-14 6-24 22" fill="none" stroke="#0e7f8c" stroke-width="12" stroke-linecap="round"/>
<path d="M92 124q-14 6-24 22" fill="none" stroke="#3fdccc" stroke-width="7" stroke-linecap="round"/>
<path d="M66 152l-20 24" stroke="#7a4a1f" stroke-width="10" stroke-linecap="round"/>
<circle cx="50" cy="128" r="26" fill="#d8f6ff" fill-opacity=".45" stroke="#ffcf4d" stroke-width="8"/>
<circle cx="50" cy="128" r="26" fill="none" stroke="#c98f10" stroke-width="2"/>
<path d="M36 116q6-8 16-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/>
"""
save("cavalo.svg", cavalo, "0 0 200 250")

# --------------------------------------------------------------------------- Polvo
tent = []
for i, (x0, dx, curl) in enumerate([(62, -46, 1), (76, -30, -1), (92, -10, 1), (108, 10, -1), (124, 30, 1), (138, 46, -1)]):
    x1, y1 = x0 + dx * 0.5, 150
    x2, y2 = x0 + dx, 176
    d = f"M{x0} 112C{x0} 132 {f(x1)} {y1} {f(x2)} {y2}q{8 * curl} 12 {-4 * curl} 16"
    tent.append(d)
polvo_t = "".join(f'<path d="{d}"/>' for d in tent)
suckers = "".join(
    f'<circle cx="{f(x0 + dx * 0.55)}" cy="{156}" r="3.2"/><circle cx="{f(x0 + dx * 0.3)}" cy="{138}" r="3"/>'
    for x0, dx in [(62, -46), (76, -30), (92, -10), (108, 10), (124, 30), (138, 46)]
)
polvo = f"""
<defs>
<radialGradient id="ph" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#f3c6ff"/><stop offset=".55" stop-color="#c26bff"/><stop offset="1" stop-color="#8b3fe0"/></radialGradient>
<radialGradient id="pe" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e2e6f6"/></radialGradient>
</defs>
<g fill="none" stroke-linecap="round"><g stroke="#7a33cc" stroke-width="22">{polvo_t}</g><g stroke="#c26bff" stroke-width="15">{polvo_t}</g></g>
<g fill="#f6d9ff">{suckers}</g>
<ellipse cx="100" cy="74" rx="62" ry="58" fill="url(#ph)" stroke="#7a33cc" stroke-width="4"/>
<g fill="#f3c6ff" opacity=".7"><circle cx="70" cy="40" r="7"/><circle cx="88" cy="28" r="4.5"/><circle cx="132" cy="38" r="5"/></g>
<circle cx="78" cy="80" r="16" fill="url(#pe)" stroke="#4a1d80" stroke-width="3"/><circle cx="122" cy="80" r="16" fill="url(#pe)" stroke="#4a1d80" stroke-width="3"/>
<circle cx="81" cy="83" r="8" fill="#14213d"/><circle cx="125" cy="83" r="8" fill="#14213d"/>
<circle cx="84" cy="79" r="3" fill="#fff"/><circle cx="128" cy="79" r="3" fill="#fff"/>
<ellipse cx="62" cy="100" rx="9" ry="6" fill="#ff8ab8" opacity=".55"/><ellipse cx="138" cy="100" rx="9" ry="6" fill="#ff8ab8" opacity=".55"/>
<path d="M88 104q12 10 24 0" fill="none" stroke="#4a1d80" stroke-width="4" stroke-linecap="round"/>
<path d="M40 70Q100 -10 160 70" fill="none" stroke="#1f2a44" stroke-width="8" stroke-linecap="round"/>
<rect x="28" y="62" width="20" height="32" rx="9" fill="#2b3d66" stroke="#14213d" stroke-width="3"/>
<rect x="152" y="62" width="20" height="32" rx="9" fill="#2b3d66" stroke="#14213d" stroke-width="3"/>
<path d="M164 92q2 22-30 24" fill="none" stroke="#2b3d66" stroke-width="5" stroke-linecap="round"/>
<circle cx="132" cy="116" r="6" fill="#5fd4ff" stroke="#14213d" stroke-width="2.5"/>
"""
save("polvo.svg", polvo, "0 0 200 200")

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
