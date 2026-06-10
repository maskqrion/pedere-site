"""
Borsa & Haber Panosu — Yerel HTTP Sunucusu
Çalıştır: python server.py
Adres:    http://localhost:8080
"""

import http.server
import socketserver
import os
from pathlib import Path

PORT = 8080
PROJECT_DIR = Path(__file__).parent

MAIN_HTML = "Borsa & Haber Panosu.html"


class CORSHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PROJECT_DIR), **kwargs)

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()

    def do_GET(self):
        # Kök URL → ana HTML dosyasını sun
        if self.path in ("/", ""):
            self.path = "/" + MAIN_HTML
        super().do_GET()

    def log_message(self, format, *args):
        # Sadece hataları ve önemli istekleri logla
        if args and str(args[1]) not in ("200", "304"):
            super().log_message(format, *args)


def main():
    os.chdir(PROJECT_DIR)
    with socketserver.TCPServer(("", PORT), CORSHandler) as httpd:
        print(f"✅ Sunucu başlatıldı → http://localhost:{PORT}")
        print(f"   Ana sayfa: http://localhost:{PORT}/")
        print(f"   Veri endpoint: http://localhost:{PORT}/data.json")
        print("   Durdurmak için: Ctrl+C")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nSunucu durduruldu.")


if __name__ == "__main__":
    main()
