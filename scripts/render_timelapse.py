"""Rekam video timelapse capaian pengelolaan sampah Lampung 2020–2029 (1920×1080, 30 fps, MP4 H.264).

Video dibuat dari dashboard itu sendiri (index.html?timelapse=1): grafik tren dan peta menara 3D yang sama,
diatur bingkai demi bingkai sehingga angka di video identik dengan dashboard. Tahun tanpa angka resmi
tidak diberi nilai; bingkai 2029 menampilkan ilustrasi target (diberi label), bukan data.

Jalankan:  python scripts/render_timelapse.py [--preview]
Butuh: playwright (chromium) dan ffmpeg.
"""
import argparse
import functools
import http.server
import shutil
import subprocess
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "media" / "timelapse_sampah_lampung_2020_2029.mp4"
FPS = 30
# (tahun, fase, detik): fase 'data' = angka resmi; 'target' = ilustrasi target; 'end' = kartu penutup
PLAN = [(2020, "data", 2.6), (2021, "data", 1.6), (2022, "data", 1.6), (2023, "data", 3.6), (2024, "data", 1.0), (2025, "data", 1.0),
        (2026, "data", 3.2), (2027, "data", 1.3), (2028, "data", 1.3), (2029, "data", 1.6), (2029, "target", 2.6), (2029, "end", 4.2)]


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true", help="hanya simpan satu bingkai per tahap ke /tmp/tl_preview_*.jpg")
    args = ap.parse_args()
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    frames = Path(tempfile.mkdtemp(prefix="tl_frames_"))
    total = sum(round(s * FPS) for _, _, s in PLAN)
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = b.new_page(viewport={"width": 1920, "height": 1080})
        pg.goto(f"http://127.0.0.1:{srv.server_address[1]}/index.html?timelapse=1")
        pg.wait_for_function("window.APP_READY === true", timeout=60000)
        pg.evaluate("document.fonts.ready")
        pg.wait_for_timeout(3000)
        i = 0
        for k, (year, phase, sec) in enumerate(PLAN):
            n = round(sec * FPS)
            for j in range(n):
                beta = -18 + 70 * i / total  # kamera berputar perlahan dan konstan sepanjang video
                pg.evaluate("([y, b, ph]) => APP.tlFrame(y, b, ph)", [year, beta, phase])
                if args.preview:
                    if j == n // 2:
                        pg.wait_for_timeout(400)
                        pg.screenshot(path=f"/tmp/tl_preview_{k:02d}_{year}_{phase}.jpg", type="jpeg", quality=88)
                else:
                    pg.screenshot(path=str(frames / f"{i:05d}.jpg"), type="jpeg", quality=93)
                i += 1
                if args.preview and j >= n // 2:
                    break
        b.close()
    srv.shutdown()
    if args.preview:
        print("pratinjau ditulis ke /tmp/tl_preview_*.jpg")
        return
    OUT.parent.mkdir(exist_ok=True)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", str(frames / "%05d.jpg"),
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(OUT)], check=True)
    shutil.rmtree(frames)
    print(f"Video ditulis: {OUT} ({total} bingkai, {total / FPS:.1f} detik)")


if __name__ == "__main__":
    main()
