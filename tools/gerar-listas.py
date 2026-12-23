# Gera js/datasets.js a partir das listas públicas baixadas.
# Uso: python tools/gerar-listas.py <pasta-com-psl.dat-confusables.txt-top-1m.csv> js/datasets.js
# Antes de gravar, compara com o arquivo que já existe e PARA (saída 1, sem gravar) se a mudança for estranha:
# uma lista de fora adulterada poderia dar nota boa a um site de golpe. Mudança verdadeira e já conferida por
# uma pessoa: rode no seu computador com --aceitar dominio1,dominio2 (só para domínio novo no topo).
import sys, json, csv, io, os, re
for saida in (sys.stdout, sys.stderr): saida.reconfigure(encoding="utf-8", errors="replace")
dl, out = sys.argv[1], sys.argv[2]
# --- PSL ---
icann, priv = [], []
sect = None
for line in open(dl + "/psl.dat", encoding="utf-8"):
    l = line.strip()
    if "BEGIN ICANN" in l: sect = "i"
    elif "BEGIN PRIVATE" in l: sect = "p"
    if not l or l.startswith("//"): continue
    r = l.split()[0].encode("idna").decode() if all(ord(c) < 128 for c in l.split()[0].replace("*","").replace("!","")) else None
    if r is None:
        try:
            pre = ""
            x = l.split()[0]
            if x.startswith("!"): pre, x = "!", x[1:]
            if x.startswith("*."): pre, x = pre + "*.", x[2:]
            r = pre + ".".join(p.encode("idna").decode() for p in x.split("."))
        except Exception:
            continue
    (icann if sect == "i" else priv).append(r)
HOSTS = ["github.io","githubusercontent.com","netlify.app","vercel.app","pages.dev","workers.dev","web.app","firebaseapp.com","herokuapp.com","azurewebsites.net","blogspot.com","glitch.me","onrender.com","repl.co","wixsite.com","weebly.com","webflow.io","ngrok.io","ngrok-free.app","ngrok.app","r2.dev","translate.goog","appspot.com","000webhostapp.com","myshopify.com","framer.app","surge.sh","fly.dev","trycloudflare.com","s3.amazonaws.com","cloudfront.net","windows.net","web.core.windows.net","duckdns.org","no-ip.org","ddns.net","myftp.org","freemyip.com","godaddysites.com","square.site","carrd.co","notion.site","gitbook.io","sharepoint.com","my.canva.site","canva.site","jimdosite.com","bitbucket.io","gitlab.io","codeberg.page","on-fleek.app","ipfs.dweb.link","dweb.link","linodeobjects.com","digitaloceanspaces.com","storage.googleapis.com","firebasestorage.app","replit.app","replit.dev","lovable.app","bolt.host","mystrikingly.com","wordpress.com","sites.google.com","site123.me","yolasite.com","tilda.ws","webcindario.com","atwebpages.com"]
privset = set(priv)
hosting = [h for h in HOSTS if h in privset]
missing_hosts = [h for h in HOSTS if h not in privset]
rules = icann + [p for p in priv if p in set(hosting)]
# --- Tranco ---
top = []
with open(dl + "/top-1m.csv", encoding="utf-8") as fh:
    for i, row in enumerate(csv.reader(fh)):
        if i >= 10000: break
        top.append(row[1].strip().lower())
# --- confusables -> ascii ---
conf = {}
for line in open(dl + "/confusables.txt", encoding="utf-8-sig"):
    if not line.strip() or line.startswith("#"): continue
    parts = [p.strip() for p in line.split(";")]
    if len(parts) < 2: continue
    src = parts[0].split(); tgt = parts[1].split()
    if len(src) != 1: continue
    t = "".join(chr(int(c, 16)) for c in tgt)
    s = chr(int(src[0], 16))
    t2 = t.lower()
    if ord(s) < 128: continue
    if len(t2) in (1, 2) and all(c in "abcdefghijklmnopqrstuvwxyz0123456789" for c in t2):
        conf[s] = t2
# --- Conferência contra lista adulterada ---
MAX_MUDANCA, TOPO = 0.15, 1000
AMOSTRA = ["itau.com.br", "bb.com.br", "bradesco.com.br", "santander.com.br", "caixa.gov.br", "nubank.com.br", "mercadopago.com.br", "www.gov.br", "acesso.gov.br", "fazenda.gov.br", "paypal.com", "chase.com", "bankofamerica.com", "irs.gov"]
SUFIXOS = ["com", "br", "com.br", "gov.br", "org.br", "net.br", "jus.br", "leg.br", "mp.br", "b.br", "gov", "gov.uk", "co.uk", "github.io"]
def anterior(caminho):
    if not os.path.exists(caminho): return None
    s = open(caminho, encoding="utf-8").read()
    pega = lambda k, fim: json.loads(re.search(r"K\." + k + "=(.+)" + fim + "\n", s).group(1))
    return {"sufixos": pega("PSL_RULES", r"\.split\(' '\);").split(" "), "sites": pega("TOP_DOMAINS", r"\.split\(' '\);").split(" "), "letras": pega("CONFUSABLES", ";")}
def conferir(antes, rules, top, conf, aceitos):
    erros = []
    ruins = [d for d in rules + top if not re.fullmatch(r"[!*a-z0-9_.-]{1,253}", d)]
    if ruins: erros.append("há %d linhas que não são domínio (ex.: %r)" % (len(ruins), ruins[0][:60]))
    faltam = [d for d in AMOSTRA if d not in set(top)]
    if faltam: erros.append("sumiram bancos ou governos conhecidos da lista de sites: " + ", ".join(faltam))
    faltam = [d for d in SUFIXOS if d not in set(rules)]
    if faltam: erros.append("sumiram finais de domínio conhecidos: " + ", ".join(faltam))
    if antes is None: return erros
    pares = lambda d: {k + "=" + v for k, v in d.items()}
    for nome, a, b in [("finais de domínio", set(antes["sufixos"]), set(rules)), ("sites mais acessados", set(antes["sites"]), set(top)), ("letras parecidas", pares(antes["letras"]), pares(conf))]:
        mudou = max(len(a - b), len(b - a)) / max(1, len(a))
        print("%s: entraram %d, saíram %d (%.1f%%)" % (nome, len(b - a), len(a - b), mudou * 100))
        if nome == "sites mais acessados" and b - a: print("  sites que entraram: " + " ".join([d for d in top if d in b - a][:1500]))
        if mudou > MAX_MUDANCA: erros.append("%s: mudou %.0f%% da lista (o máximo é %.0f%%)" % (nome, mudou * 100, MAX_MUDANCA * 100))
    conhecidos = set(antes["sites"]) | aceitos
    novos = [d for d in top[:TOPO] if d not in conhecidos]
    if novos: erros.append("entraram direto entre os %d mais acessados sites que não estavam na lista anterior: %s" % (TOPO, ", ".join(d[:80] for d in novos[:20])))
    return erros
aceitos = set(sys.argv[sys.argv.index("--aceitar") + 1].lower().split(",")) if "--aceitar" in sys.argv[3:-1] else set()
erros = conferir(anterior(out), rules, top, conf, aceitos)
if erros:
    print("PAREI: a lista nova parece adulterada ou com defeito. Nada foi gravado.\n- " + "\n- ".join(erros))
    sys.exit(1)
js = "/* Gerado automaticamente — listas públicas embutidas (offline).\n" \
     " * Public Suffix List (publicsuffix.org, MPL-2.0) — regras ICANN + hospedagens gratuitas\n" \
     " * Tranco top 10.000 (tranco-list.eu) — domínios populares, gerado em " + __import__("datetime").date.today().isoformat() + "\n" \
     " * Unicode confusables.txt (unicode.org, UTS #39) — só os que viram letras/dígitos ASCII\n */\n"
js += "(function(){const K=window.ISCA=window.ISCA||{};\n"
js += "K.PSL_RULES=" + json.dumps(" ".join(rules)) + ".split(' ');\n"
js += "K.FREE_HOSTING=" + json.dumps(hosting) + ";\n"
js += "K.TOP_DOMAINS=" + json.dumps(" ".join(top)) + ".split(' ');\n"
js += "K.CONFUSABLES=" + json.dumps(conf, ensure_ascii=True) + ";\n})();\n"
open(out, "w", encoding="utf-8").write(js)
print("psl rules", len(rules), "hosting", len(hosting), "missing", missing_hosts, "top", len(top), "conf", len(conf), "bytes", len(js.encode()))
