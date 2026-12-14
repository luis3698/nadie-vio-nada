"""Servidor local para el juego. Fija el tipo de los .js: en Windows el registro puede dar otro."""
import functools
import http.server
import os
import pathlib
import shutil
import subprocess
import sys
import time
import urllib.request
import webbrowser

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8080
OLLAMA_URL = "http://localhost:11434/api/tags"


def ollama_up():
    try:
        with urllib.request.urlopen(OLLAMA_URL, timeout=1):
            return True
    except OSError:
        return False


def start_ollama():
    """Si Ollama está instalado pero apagado, lo enciende para que la IA quede disponible."""
    if ollama_up():
        return
    installed = pathlib.Path(os.environ.get("LOCALAPPDATA", ""), "Programs", "Ollama", "ollama.exe")
    exe = shutil.which("ollama") or (str(installed) if installed.is_file() else None)
    if not exe:
        print("Sin Ollama: se puede jugar la demo.")
        return
    print("Encendiendo Ollama...")
    subprocess.Popen([exe, "serve"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(20):
        if ollama_up():
            return
        time.sleep(0.5)
    print("Ollama no respondió. Ábrelo a mano y recarga la página.")


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".css": "text/css"}

    def end_headers(self):
        # Sin caché: tras actualizar el juego no se mezclan archivos viejos con nuevos.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    # Con un puerto como argumento no abre el navegador.
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    handler = functools.partial(Handler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
        url = f"http://localhost:{port}"
        print(f"Nadie vio nada: {url}  (Ctrl+C para salir)")
        if len(sys.argv) == 1:
            start_ollama()
            webbrowser.open(url)
        server.serve_forever()
