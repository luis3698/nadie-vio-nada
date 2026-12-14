"""Servidor local para el juego. Fija el tipo de los .js: en Windows el registro puede dar otro."""
import functools
import http.server
import pathlib
import webbrowser

ROOT = pathlib.Path(__file__).resolve().parent.parent
PORT = 8080


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".js": "text/javascript", ".css": "text/css"}


if __name__ == "__main__":
    handler = functools.partial(Handler, directory=str(ROOT))
    with http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler) as server:
        url = f"http://localhost:{PORT}"
        print(f"Nadie vio nada: {url}  (Ctrl+C para salir)")
        webbrowser.open(url)
        server.serve_forever()
