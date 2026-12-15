"""Ekspor dashboard ke PDF (satu bagian per halaman, vektor) untuk berkas DASHBOARD_NamaTim_NamaKampus.pdf.

Jalankan:  python scripts/export_pdf.py [--url https://alamat-dashboard] [--out "DASHBOARD_Tree Frog_Politeknik Siber dan Sandi Negara.pdf"]
Butuh: pip install playwright pypdf; playwright install chromium
"""
import argparse
import base64
import functools
import http.server
import io
import threading
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import sync_playwright
from pypdf import PdfReader, PdfWriter

ROOT = Path(__file__).resolve().parents[1]
WIDTH = 1440


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default="", help="alamat dashboard yang sudah tayang (dicetak di halaman pertama)")
    ap.add_argument("--out", default=str(ROOT / "DASHBOARD_Tree Frog_Politeknik Siber dan Sandi Negara.pdf"))
    args = ap.parse_args()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    page_url = f"http://127.0.0.1:{srv.server_address[1]}/index.html?export=1" + (f"&url={quote(args.url, safe='')}" if args.url else "")
    writer = PdfWriter()
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = b.new_page(viewport={"width": WIDTH, "height": 1000})
        pg.emulate_media(media="screen")
        pg.goto(page_url)
        pg.wait_for_function("window.APP_READY === true", timeout=20000)
        pg.wait_for_timeout(3000)
        ids = pg.evaluate("[...document.querySelectorAll('section[data-export]')].map(s => s.id)")
        for sid in ids:
            pg.evaluate("(id) => document.querySelectorAll('section[data-export]').forEach(s => { s.style.display = s.id === id ? '' : 'none'; })", sid)
            pg.wait_for_timeout(700)
            # Kanvas WebGL tidak ikut tercetak: foto adegan 3D lalu ganti dengan gambar
            for el in pg.locator(f"#{sid} .gl-chart").all():
                if el.get_attribute("data-snap"):
                    continue
                pg.wait_for_timeout(2500)
                png = base64.b64encode(el.screenshot()).decode()
                el.evaluate("(e, src) => { e.setAttribute('data-snap', '1'); e.innerHTML = `<img src=\"data:image/png;base64,${src}\" style=\"width:100%;height:100%;display:block\">`; }", png)
            pg.wait_for_timeout(300)
            h = pg.evaluate("Math.ceil(document.querySelector('.main').getBoundingClientRect().height) + 8")
            pdf = pg.pdf(width=f"{WIDTH}px", height=f"{h}px", print_background=True, margin={"top": "0", "bottom": "0", "left": "0", "right": "0"})
            r = PdfReader(io.BytesIO(pdf))
            writer.add_page(r.pages[0])
            print(f"  halaman {len(writer.pages)}: #{sid} ({h}px, {len(r.pages)} hlm sumber)")
        b.close()
    srv.shutdown()
    writer.add_metadata({"/Title": "Diangkut, Bukan Dikelola: Peta Prioritas Krisis Sampah 15 Kabupaten/Kota Lampung Menuju 100% Terkelola 2029",
                         "/Author": "Tim Tree Frog — Politeknik Siber dan Sandi Negara"})
    with open(args.out, "wb") as fh:
        writer.write(fh)
    print(f"PDF ditulis: {args.out} ({len(writer.pages)} halaman)")


if __name__ == "__main__":
    main()
