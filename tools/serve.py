"""Servidor local para el juego. Fija el tipo de los .js: en Windows el registro puede dar otro."""
import functools
import http.server
import pathlib
import sys
import webbrowser

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8080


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
            webbrowser.open(url)
        server.serve_forever()
