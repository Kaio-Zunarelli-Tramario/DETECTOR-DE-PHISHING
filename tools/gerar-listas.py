# Gera js/datasets.js a partir das listas públicas baixadas.
# Uso: python tools/gerar-listas.py <pasta-com-psl.dat-confusables.txt-top-1m.csv> js/datasets.js
import sys, json, csv, io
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
