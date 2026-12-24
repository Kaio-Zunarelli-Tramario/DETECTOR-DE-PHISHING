# Servidor do "Abrir ISCA.bat": entrega só os arquivos do ISCA e só para este computador.
# - escuta em 127.0.0.1 (a rede da casa não alcança);
# - confere o Host, para um site de fora não conseguir ler a página por um nome que aponta para cá (DNS rebinding);
# - entrega só o que o app usa: não lista pastas nem mostra .git, tests, tools ou laudos salvos na pasta.
# Uso: python -I tools/servidor.py [porta] [--sem-abrir]
import os, sys, threading, webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote

RAIZ = os.path.realpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
PASTAS = {"assets", "js", "vendor", "extensao"}
ARQUIVOS = {"index.html", "sw.js", "manifest.webmanifest"}
NUMEROS = [a for a in sys.argv[1:] if a.isdigit()]
PORTA = int(NUMEROS[0]) if NUMEROS else 8765
HOSTS = {"127.0.0.1:%d" % PORTA, "localhost:%d" % PORTA}


class Isca(SimpleHTTPRequestHandler):
    server_version, sys_version = "ISCA", ""
    timeout = 10  # conexão parada é fechada
    # Tipos fixos: no Windows o registro pode dizer que .js é texto, e o navegador não rodaria
    extensions_map = {
        "": "application/octet-stream", ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
        ".json": "application/json", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm", ".svg": "image/svg+xml", ".png": "image/png",
        ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp4": "video/mp4", ".webm": "video/webm",
        ".vtt": "text/vtt; charset=utf-8", ".zip": "application/zip", ".gz": "application/gzip", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8",
    }

    def __init__(self, *a, **k):
        super().__init__(*a, directory=RAIZ, **k)

    def liberado(self):
        caminho = unquote(self.path.split("?")[0].split("#")[0])
        if caminho == "/":
            return True
        if any(c in caminho for c in "\\:~\0") or any(p.startswith(".") or p.endswith((".", " ")) for p in caminho.split("/") if p):
            return False
        # Caminho de verdade no disco (resolve maiúsculas e atalhos), sempre dentro da pasta do ISCA
        real = os.path.realpath(self.translate_path(self.path))
        if not os.path.isfile(real) or not real.startswith(RAIZ + os.sep):
            return False
        partes = os.path.relpath(real, RAIZ).lower().split(os.sep)
        return partes[0] in ARQUIVOS if len(partes) == 1 else partes[0] in PASTAS

    def send_head(self):
        if self.headers.get_all("Host", []) not in [[h] for h in HOSTS]:
            self.send_error(403, "Host recusado")
            return None
        if not self.liberado():
            self.send_error(404, "Nao encontrado")
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404, "Nao encontrado")
        return None

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, *a):
        pass


class Servidor(ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"  # no Windows, reusar deixaria dois programas na mesma porta
    daemon_threads = True


if __name__ == "__main__":
    try:
        srv = Servidor(("127.0.0.1", PORTA), Isca)
    except OSError as e:
        print("Nao consegui abrir a porta %d (%s). Talvez o ISCA ja esteja aberto." % (PORTA, e))
        sys.exit(1)
    url = "http://127.0.0.1:%d/" % PORTA
    print("ISCA rodando em " + url + "  -  feche esta janela para encerrar.", flush=True)
    if "--sem-abrir" not in sys.argv:
        threading.Timer(0.5, webbrowser.open, [url]).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
