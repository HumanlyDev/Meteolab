#!/usr/bin/env python3
"""Zero-dependency local HTTP development server for Meteolab."""

import argparse
import functools
import http.server
import os
import socketserver
import sys
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))


class MeteolabHandler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".webmanifest": "application/manifest+json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".ico": "image/x-icon",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True


def start_server(port: int, open_browser: bool = False):
    handler = functools.partial(MeteolabHandler, directory=ROOT)
    for attempt in range(10):
        candidate = port + attempt
        try:
            httpd = ReusableTCPServer(("127.0.0.1", candidate), handler)
            url = f"http://localhost:{candidate}"
            print(f"Meteolab serving {ROOT} at {url} (Ctrl+C to stop)", flush=True)
            if open_browser:
                webbrowser.open(url)
            try:
                httpd.serve_forever()
            except KeyboardInterrupt:
                print("\nServer stopped.")
            finally:
                httpd.server_close()
            return
        except OSError:
            continue
    print(f"Error: Could not bind to ports {port}..{port + 9}", file=sys.stderr)
    sys.exit(1)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Serve Meteolab locally.")
    parser.add_argument("--port", type=int, default=8765, help="Starting port (default: 8765)")
    parser.add_argument("--open", action="store_true", help="Open in default browser")
    args = parser.parse_args()
    start_server(args.port, args.open)
