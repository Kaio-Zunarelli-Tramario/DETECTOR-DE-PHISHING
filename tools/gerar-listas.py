# Gera js/datasets.js a partir das listas públicas baixadas.
# Uso: python tools/gerar-listas.py <pasta-com-psl.dat-confusables.txt-top-1m.csv> js/datasets.js
#      python tools/gerar-listas.py --conferir <datasets-novo.js> js/datasets.js   (só confere e escreve o resumo; não grava)
#      python tools/gerar-listas.py --nova-referencia js/datasets.js               (só uma pessoa, depois de conferir os nomes)
# Antes de gravar, compara com o arquivo que já existe e com a REFERÊNCIA FIXA (tools/listas-referencia.json), e PARA (saída 1,
# sem gravar) se a mudança for estranha: uma lista de fora adulterada poderia dar nota boa a um site de golpe. A referência
# existe para a mudança aos poucos: o robô nunca mexe nela, então trocas pequenas todo mês se somam até parar aqui.
# Mudança verdadeira e já conferida por uma pessoa: rode no seu computador com --aceitar dominio1,dominio2.
import sys, json, csv, os, re, datetime
for saida in (sys.stdout, sys.stderr): saida.reconfigure(encoding="utf-8", errors="replace")
def opcao(nome, padrao=""): return sys.argv[sys.argv.index(nome) + 1] if nome in sys.argv[:-1] else padrao
REFERENCIA = opcao("--referencia", os.path.join(os.path.dirname(os.path.abspath(__file__)), "listas-referencia.json"))
aceitos = set(x for x in opcao("--aceitar").lower().split(",") if x)
def ler_js(caminho):
    if not os.path.exists(caminho): return None
    s = open(caminho, encoding="utf-8").read()
    pega = lambda k, fim: json.loads(re.search(r"K\." + k + "=(.+)" + fim + "\n", s).group(1))
    return {"sufixos": pega("PSL_RULES", r"\.split\(' '\);").split(" "), "hospedagens": pega("FREE_HOSTING", ";"), "sites": pega("TOP_DOMAINS", r"\.split\(' '\);").split(" "), "letras": pega("CONFUSABLES", ";")}
def escrever_js(d, data):
    return ("/* Gerado automaticamente — listas públicas embutidas (offline).\n"
        " * Public Suffix List (publicsuffix.org, MPL-2.0) — regras ICANN + hospedagens gratuitas\n"
        " * Tranco top 10.000 (tranco-list.eu) — domínios populares, gerado em " + data + "\n"
        " * Unicode confusables.txt (unicode.org, UTS #39) — só os que viram letras/dígitos ASCII\n */\n"
        "(function(){const K=window.ISCA=window.ISCA||{};\n"
        "K.PSL_RULES=" + json.dumps(" ".join(d["sufixos"])) + ".split(' ');\n"
        "K.FREE_HOSTING=" + json.dumps(d["hospedagens"]) + ";\n"
        "K.TOP_DOMAINS=" + json.dumps(" ".join(d["sites"])) + ".split(' ');\n"
        "K.CONFUSABLES=" + json.dumps(d["letras"], ensure_ascii=True) + ";\n})();\n")

# --- Conferência contra lista adulterada ---
MAX_MUDANCA, MAX_ACUMULADO, TOPO, MARCA = 0.15, 0.25, 1000, 2000  # MARCA: até aqui o motor trata o nome do site como marca imitável
AMOSTRA = ["itau.com.br", "bb.com.br", "bradesco.com.br", "santander.com.br", "caixa.gov.br", "nubank.com.br", "mercadopago.com.br", "www.gov.br", "acesso.gov.br", "fazenda.gov.br", "paypal.com", "chase.com", "bankofamerica.com", "irs.gov"]
SUFIXOS = ["com", "br", "com.br", "gov.br", "org.br", "net.br", "jus.br", "leg.br", "mp.br", "b.br", "gov", "gov.uk", "co.uk", "github.io"]
# Finais baratos e nomes de banco, pagamento ou entrega: aparecem primeiro no resumo e, se o site é novo, não entram sozinhos
RISCO = re.compile(r"\.(?:top|xyz|icu|cyou|cfd|sbs|click|link|live|shop|store|online|site|website|space|fun|club|vip|win|buzz|rest|monster|quest|bond|lol|zip|mov|info|biz|cc|ru|cn|tk|ml|ga|cf|gq|pw|su)$|banco|bank|itau|bradesco|santander|caixa|nubank|pix|pag|pay|login|conta|account|secur|segur|entrega|correio|taxa|receita|gov")
def suspeito(d, conhecidos): return d not in conhecidos and d not in aceitos and bool(RISCO.search(d)) and not re.search(r"\.gov(?:\.[a-z]{2})?$", d)
def nomes(titulo, itens, dominio=lambda x: x.split(" ")[0]):
    if not itens: return
    itens = sorted(itens, key=lambda x: not RISCO.search(dominio(x)))
    n = sum(1 for x in itens if RISCO.search(dominio(x)))
    print("%s (%d):%s" % (titulo, len(itens), " olhe primeiro: " + ", ".join(itens[:n]) + ("  | demais:" if n < len(itens) else "") if n else ""))
    if n < len(itens): print("  " + ", ".join(itens[n:]))
def conferir(novo, antes, ref):
    erros, sites, sufixos, letras = [], novo["sites"], novo["sufixos"], novo["letras"]
    ruins = [d for d in sufixos + sites + novo["hospedagens"] if not re.fullmatch(r"[!*a-z0-9_.-]{1,253}", d)]
    if ruins: return ["há %d linhas que não são domínio (ex.: %r)" % (len(ruins), ruins[0][:60])]
    if any(len(k) != 1 or ord(k) < 128 or not re.fullmatch(r"[a-z0-9]{1,2}", v) for k, v in letras.items()): return ["letras parecidas: há linhas fora do formato"]
    if len(set(sites)) != len(sites): erros.append("a lista de sites tem nomes repetidos")
    pos, spos = {d: i + 1 for i, d in enumerate(sites)}, set(sufixos)
    faltam = [d for d in AMOSTRA if d not in pos]
    if faltam: erros.append("sumiram bancos ou governos conhecidos da lista de sites: " + ", ".join(faltam))
    faltam = [d for d in SUFIXOS if d not in spos]
    if faltam: erros.append("sumiram finais de domínio conhecidos: " + ", ".join(faltam))
    pares = lambda d: {k + "=" + v for k, v in d.items()}
    for quando, base, limite in [("desde a última lista", antes, MAX_MUDANCA), ("desde a referência fixa", ref, MAX_ACUMULADO)]:
        if base is None: continue
        for nome, a, b in [("finais de domínio", set(base["sufixos"]), spos), ("sites mais acessados", set(base["sites"]), set(sites)), ("letras parecidas", pares(base["letras"]), pares(letras))]:
            mudou = max(len(a - b), len(b - a)) / max(1, len(a))
            print("%s, %s: entraram %d, saíram %d (%.1f%% de no máximo %.0f%%)" % (nome, quando, len(b - a), len(a - b), mudou * 100, limite * 100))
            if mudou > limite: erros.append("%s: mudou %.0f%% da lista %s (o máximo é %.0f%%)" % (nome, mudou * 100, quando, limite * 100))
    # Topo: tem de estar na referência, em qualquer posição. Entrar embaixo num mês e subir no outro não adianta
    velhos = {d: i + 1 for i, d in enumerate(ref["sites"])}
    novos = [d for d in sites[:TOPO] if d not in velhos and d not in aceitos]
    if novos: erros.append("estão entre os %d mais acessados sites que não existem na referência fixa: %s" % (TOPO, ", ".join(d[:80] for d in novos[:20])))
    novos = [d for d in sites[TOPO:] if suspeito(d, velhos)]
    if novos: erros.append("sites novos com cara de golpe não podem entrar sem uma pessoa aceitar: " + ", ".join(d[:80] for d in novos[:20]))
    # Finais de domínio: um final novo muda quem é o dono de um endereço
    sref, lista = set(ref["sufixos"]), set(sites) | set(ref["sites"]) | set(AMOSTRA)
    ruim = [s for s in sufixos if s not in sref and s not in aceitos and (s.lstrip("!*.") in lista or ("." in s and len(s.split(".")[-1]) > 2 and s not in HOSTS))]
    if ruim: erros.append("finais de domínio novos que são sites ou que só o dono do domínio deveria ter: " + ", ".join(d[:80] for d in ruim[:20]))
    em_uso = {".".join(d.split(".")[k:]) for d in ref["sites"] for k in range(1, d.count(".") + 1)}
    ruim = [s for s in ref["sufixos"] if s not in spos and s not in aceitos and (s in em_uso or s in HOSTS)]
    if ruim: erros.append("sumiram finais de domínio que estão em uso: " + ", ".join(ruim[:20]))
    # Letras latinas, gregas e cirílicas parecidas são as dos golpes: não podem sumir nem trocar de par
    ruim = [k + "=" + v for k, v in ref["letras"].items() if letras.get(k) != v and ord(k) < 0x530 and k not in aceitos]
    if ruim: erros.append("letras parecidas de alfabetos comuns sumiram ou mudaram: " + ", ".join(ruim[:20]))
    # Nomes para a pessoa conferir: tudo o que é novo ou subiu passa a ganhar mais confiança
    a = {d: i + 1 for i, d in enumerate((antes or ref)["sites"])}
    nomes("Sites novos, com a posição", ["%s (%d)" % (d, p) for d, p in pos.items() if d not in a])
    nomes("Sites que subiram muito desde a última lista", ["%s (%d -> %d)" % (d, a[d], p) for d, p in pos.items() if d in a and (a[d] - p >= 1000 and p * 2 <= a[d] or a[d] > MARCA >= p)])
    nomes("Sites que subiram muito desde a referência fixa", ["%s (%d -> %d)" % (d, velhos[d], p) for d, p in pos.items() if d in velhos and d in a and a[d] != velhos[d] and velhos[d] - p >= 1000 and p * 2 <= velhos[d]])
    asuf, alet = set((antes or ref)["sufixos"]), (antes or ref)["letras"]
    nomes("Finais de domínio novos", [s for s in sufixos if s not in asuf]); nomes("Finais de domínio que saíram", sorted(asuf - spos))
    letra = lambda k, v: "U+%04X=%s" % (ord(k), v)
    nomes("Letras novas ou trocadas", [letra(k, v) for k, v in letras.items() if alet.get(k) != v], lambda x: ""); nomes("Letras que saíram", [letra(k, v) for k, v in alet.items() if k not in letras], lambda x: "")
    return erros
def parar(erros):
    if erros: print("PAREI: a lista nova parece adulterada ou com defeito. Nada foi gravado.\n- " + "\n- ".join(erros)); sys.exit(1)
def ler_referencia():
    try: r = json.load(open(REFERENCIA, encoding="utf-8")); return {"sufixos": r["sufixos"].split(" "), "sites": r["sites"].split(" "), "letras": r["letras"]}
    except (OSError, ValueError, KeyError, AttributeError): parar(["não achei a referência fixa em tools/listas-referencia.json"])
HOSTS = ["github.io","githubusercontent.com","netlify.app","vercel.app","pages.dev","workers.dev","web.app","firebaseapp.com","herokuapp.com","azurewebsites.net","blogspot.com","glitch.me","onrender.com","repl.co","wixsite.com","weebly.com","webflow.io","ngrok.io","ngrok-free.app","ngrok.app","r2.dev","translate.goog","appspot.com","000webhostapp.com","myshopify.com","framer.app","surge.sh","fly.dev","trycloudflare.com","s3.amazonaws.com","cloudfront.net","windows.net","web.core.windows.net","duckdns.org","no-ip.org","ddns.net","myftp.org","freemyip.com","godaddysites.com","square.site","carrd.co","notion.site","gitbook.io","sharepoint.com","my.canva.site","canva.site","jimdosite.com","bitbucket.io","gitlab.io","codeberg.page","on-fleek.app","ipfs.dweb.link","dweb.link","linodeobjects.com","digitaloceanspaces.com","storage.googleapis.com","firebasestorage.app","replit.app","replit.dev","lovable.app","bolt.host","mystrikingly.com","wordpress.com","sites.google.com","site123.me","yolasite.com","tilda.ws","webcindario.com","atwebpages.com"]
if sys.argv[1] == "--nova-referencia":
    d = ler_js(sys.argv[2])
    json.dump({"feita_em": datetime.date.today().isoformat(), "sufixos": " ".join(d["sufixos"]), "sites": " ".join(d["sites"]), "letras": d["letras"]}, open(REFERENCIA, "w", encoding="utf-8", newline="\n"), indent=0)
    print("Referência fixa gravada:", len(d["sites"]), "sites. Confira o que mudou antes de enviar."); sys.exit(0)
if sys.argv[1] == "--conferir":
    # O arquivo vira código no site: tem de ser exatamente o que este programa escreveria com estes dados
    texto, data = open(sys.argv[2], encoding="utf-8", newline="").read(), ""
    try: novo = ler_js(sys.argv[2]); data = re.search(r"gerado em (\d{4}-\d\d-\d\d)\n", texto).group(1)
    except (AttributeError, ValueError): novo = None
    if not novo or escrever_js(novo, data) != texto: parar(["o arquivo tem algo além das listas"])
    parar(conferir(novo, ler_js(sys.argv[3]), ler_referencia())); sys.exit(0)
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
novo = {"sufixos": rules, "hospedagens": hosting, "sites": top, "letras": conf}
ref = ler_referencia()
# Fora do topo, site novo com cara de golpe fica de fora: não ganha confiança, e o robô segue. No topo, conferir() para tudo
na_ref = set(ref["sites"])
fora = [d for d in top[TOPO:] if suspeito(d, na_ref)]
if fora:
    print("Sites novos deixados de fora por cautela (%d). Para incluir, uma pessoa confere e usa --aceitar: %s" % (len(fora), ", ".join(d[:80] for d in fora)))
    sfora = set(fora); novo["sites"] = top = [d for d in top if d not in sfora]
parar(conferir(novo, ler_js(out), ref))
js = escrever_js(novo, datetime.date.today().isoformat())
open(out, "w", encoding="utf-8", newline="\n").write(js)
print("Gravado: %d finais, %d hospedagens (fora da lista: %s), %d sites, %d letras, %d bytes" % (len(rules), len(hosting), " ".join(missing_hosts) or "nenhuma", len(top), len(conf), len(js.encode())))
