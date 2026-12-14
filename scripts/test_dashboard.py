"""Uji otomatis dashboard: angka yang tampil = angka yang dihitung ulang dari CSV analisis.

Nilai harapan dihitung di sini dengan pandas langsung dari analisis/03_output/*.csv,
terpisah dari kode JavaScript dashboard. Lalu dashboard dibuka di Chromium (Playwright)
dan setiap angka, filter, slider, profil, tampilan ponsel, dan tautan unduhan diperiksa.

Jalankan:  python scripts/test_dashboard.py      (butuh: pip install playwright pandas; playwright install chromium)
"""
import functools
import http.server
import re
import sys
import threading
from pathlib import Path

import pandas as pd
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "analisis" / "03_output"
LAMSEL = "Lampung Selatan"


def idf(x, d=1):
    """Format angka gaya Indonesia, sama dengan dashboard (−0 ditampilkan 0)."""
    if abs(x) < 0.5 * 10 ** -d:
        x = 0.0
    s = f"{x:,.{d}f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return s.replace("-", "−")


# ------------------------------------------------------------------ nilai harapan dari CSV
kab = pd.read_csv(OUT / "dashboard_kabkota.csv")
kea = pd.read_csv(OUT / "dashboard_keandalan_data.csv")
prov = pd.read_csv(OUT / "peringkat_provinsi_sipsn2026.csv")
sim = pd.read_csv(OUT / "dashboard_simulasi_skenario.csv")
par = pd.read_csv(OUT / "dashboard_pareto.csv")
kor = pd.read_csv(OUT / "analisis_korelasi_spearman.csv")
k = kab.merge(kea[["kab", "timbulan23_tpd"]], on="kab")
x = k[k.kab != LAMSEL]
w = lambda d, c, ww: (d[c] * d[ww]).sum() / d[ww].sum()
E = {}
E["pct26"], E["pct26_x"] = w(k, "terkelola26_pct", "timbulan26_tpd"), w(x, "terkelola26_pct", "timbulan26_tpd")
E["pct23"], E["pct23_x"] = w(k, "terkelola23_klh_pct", "timbulan23_tpd"), w(x, "terkelola23_klh_pct", "timbulan23_tpd")
E["tak"], E["timb"] = k.tak_terkelola26_tpd.sum(), k.timbulan26_tpd.sum()
E["tak_pct"] = E["tak"] / E["timb"] * 100
E["nas"] = prov.terkelola.sum() / prov.timbulan.sum() * 100
E["rank"] = int((prov[prov.provinsi != "Lampung"].pct_terkelola > E["pct26"]).sum() + 1)
E["rank_x"] = int((prov[prov.provinsi != "Lampung"].pct_terkelola > E["pct26_x"]).sum() + 1)
top3 = k.nlargest(3, "tak_terkelola26_tpd")
E["top3_share"] = top3.tak_terkelola26_tpd.sum() / E["tak"] * 100
E["need"] = (100 - E["pct26"]) / 3
E["hist"] = (E["pct26"] - E["pct23"]) / 3
E["od_aktual"] = int(k.tpa_aktual_dlh24.str.lower().str.startswith("open dumping").sum())

# Seri tahunan versi DLH dihitung ulang langsung dari berkas mentah (bukan dari data.js)
RAW = ROOT / "analisis" / "01_raw"
num_id = lambda v: float(str(v).replace(".", "").replace(",", "."))
dlh = pd.read_csv(RAW / "dlh_lampung_grafik_2020_2022_total_provinsi_raw.csv", sep=";", dtype=str)
DLH = {int(r.tahun): (float(r.total_pengurangan_ton_tahun.replace(",", "")) + float(r.total_penanganan_ton_tahun.replace(",", ""))) / float(r.total_timbulan_ton_tahun.replace(",", "")) * 100 for r in dlh.itertuples()}
t22 = pd.read_csv(RAW / "kepgub2025_tabel2_2_dlh2023_raw.csv", sep=";", dtype=str)
t22 = t22[t22.No.str.fullmatch(r"\d+", na=False)]
DLH[2023] = (t22["Pengurangan (ton/tahun) B"].map(num_id).sum() + t22["Penanganan (ton/tahun) C"].map(num_id).sum()) / t22["Timbulan (ton/tahun) A"].map(num_id).sum() * 100

results = []
GL_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]


def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{srv.server_address[1]}/index.html"
    with sync_playwright() as p:
        b = p.chromium.launch(args=GL_ARGS)
        pg = b.new_page(viewport={"width": 1440, "height": 900})
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(url)
        pg.wait_for_function("window.APP_READY === true", timeout=20000)
        pg.wait_for_timeout(2500)

        # 1. KPI default (15 daerah)
        kpi = pg.inner_text("#kpis")
        for label, val in [("tak terkelola %", idf(E["tak_pct"]) + "%"), ("tak terkelola ton", idf(E["tak"])),
                           ("terkelola 2026", idf(E["pct26"]) + "%"), ("nasional", idf(E["nas"]) + "%"),
                           ("peringkat", f"ke-{E['rank']}"), ("peringkat tanpa Lamsel", f"ke-{E['rank_x']}"),
                           ("capaian 2023", idf(E["pct23"])), ("tiga daerah", idf(E["top3_share"]) + "%"),
                           ("TPA open dumping", f"{E['od_aktual']} dari 15"), ("RIPS sah", "0 dari 15"),
                           ("laju dibutuhkan", "+" + idf(E["need"])), ("rasio laju", idf(E["need"] / E["hist"], 0) + "×")]:
            check(f"KPI {label} = {val}", val in kpi)
        check(f"Angka kepala halaman: +{idf(E['need'])} poin/tahun", "+" + idf(E["need"]) in pg.inner_text(".headstat"))
        check("Tidak ada placeholder data kosong", pg.evaluate("[...document.querySelectorAll('[data-v]')].every(e => e.textContent && e.textContent !== '?')"))

        # 2. Teks naratif memuat angka kunci
        body = pg.inner_text(".main")
        for val in [idf(E["pct26_x"]) + "%", idf(E["pct23_x"]) + "%", f"ke-{E['rank_x']} dari 38", "50,3%", "80,5%"]:
            check(f"Teks naratif memuat {val}", val in body)
        od = kor[(kor.variabel == "TPA open dumping (SIPSN)") & kor.sampel.str.startswith("semua")].iloc[0]
        check("Teks korelasi open dumping", f"ρ = {idf(od.rho_spearman, 2)} (p = {idf(od.p, 3)}" in body)

        # 3. Pareto: urutan dan nilai sama dengan dashboard_pareto.csv
        pdat = pg.evaluate("APP.charts.chPareto.getOption().series[0].data.map(d => [d.name, d.value])")
        check("Pareto: 15 batang", len(pdat) == 15)
        check("Pareto: urutan = CSV", [d[0] for d in pdat] == par.kab.tolist())
        check("Pareto: nilai = CSV (±0,01)", all(abs(a[1] - b) < 0.01 for a, b in zip(pdat, par.tak_terkelola26_tpd)))

        # 4. Skenario siap pakai = dashboard_simulasi_skenario.csv
        js_sc = pg.evaluate("APP.PRESETS.map(p => APP.calc.simProv(APP.calc.provRows(true), p.t))")
        csv_sc = sim.terkelola_provinsi_pct.tolist()
        csv_map = [csv_sc[0]] + csv_sc[2:]  # S0b (tanpa Lamsel) diuji terpisah
        ids = pg.evaluate("APP.PRESETS.map(p => p.id)")
        check("Jumlah skenario siap pakai = CSV (tanpa S0b)", len(ids) == len(csv_map))
        for pid, a, e in zip(ids, js_sc, csv_map):
            check(f"Skenario {pid}: {idf(a)} = CSV {idf(e)}", idf(a) == idf(e))
        check(f"Skenario S0b tanpa Lamsel = CSV {idf(csv_sc[1])}", idf(pg.evaluate("APP.calc.pct26(APP.calc.provRows(false))")) == idf(csv_sc[1]))

        # 5. Slider: target 3 prioritas 50%
        pg.fill("#rTop3", "50")
        pg.dispatch_event("#rTop3", "input")
        out = pg.inner_text("#simOut")
        check("Slider 3 prioritas 50% → 40,4%", idf(csv_sc[4]) + "%" in out, out[:60])
        pg.click("#presets button[data-id='S0']")
        check("Preset S0 kembali ke kondisi saat ini", idf(E["pct26"]) + "%" in pg.inner_text("#simOut"))

        # 6. Sakelar Lampung Selatan
        pg.click("#lblLamsel")
        pg.wait_for_timeout(300)
        kpi2 = pg.inner_text("#kpis")
        check(f"Tanpa Lamsel: terkelola {idf(E['pct26_x'])}%", idf(E["pct26_x"]) + "%" in kpi2)
        check(f"Tanpa Lamsel: peringkat ke-{E['rank_x']}", f"ke-{E['rank_x']}" in kpi2)
        check("Tanpa Lamsel: Pareto 14 batang", pg.evaluate("APP.charts.chPareto.getOption().series[0].data.length") == 14)
        pg.click("#lblLamsel")
        pg.wait_for_timeout(300)
        check("Sakelar kembali: 15 daerah", pg.evaluate("APP.calc.provRows().length") == 15)

        # 7. Filter klaster
        pg.click("#klList .kl-item[data-k='K1']")
        pg.wait_for_timeout(300)
        n_view = pg.evaluate("APP.calc.viewRows().length")
        check("Filter K1 mati: 13 daerah tampil", n_view == int((~kab.klaster.str.startswith("K1")).sum()))
        check("Strip pilihan muncul", "Pilihan Anda" in pg.inner_text("#selStrip"))
        check("Peta kecil tetap 15 wilayah", pg.evaluate("APP.charts.mPct.getOption().series[0].data.length") == 15)
        check("Menara 3D di luar filter dipudarkan (2 menara K1)", pg.evaluate("APP.HAS_GL ? APP.gl.ch3d.getOption().series[1].data.filter(d => d.itemStyle.opacity < 0.5).length : 2") == 2)
        check("Grafik lereng ikut filter: 13 garis", pg.evaluate("APP.charts.chSlope.getOption().series.length") == 13)
        pg.click("#klList .kl-item[data-k='K1']")
        pg.wait_for_timeout(300)

        # 8. Profil daerah
        pg.select_option("#selKab", "Bandar Lampung")
        pg.wait_for_timeout(400)
        bl = kab[kab.kab == "Bandar Lampung"].iloc[0]
        dtxt = pg.inner_text("#drawer")
        check("Profil Bandar Lampung terbuka", pg.evaluate("document.getElementById('drawer').classList.contains('open')"))
        check(f"Profil memuat tak terkelola {idf(bl.tak_terkelola26_tpd)}", idf(bl.tak_terkelola26_tpd) in dtxt)
        check("Profil memuat TPA Bakung", "TPA Bakung" in dtxt)
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(300)
        check("Profil tertutup dengan Esc", not pg.evaluate("document.getElementById('drawer').classList.contains('open')"))

        # 9. Peta kecil dan mode warna peta 3D
        for leg in ["lPct", "lTpa", "lRips", "lBsu"]:
            check(f"Legenda peta kecil #{leg} terisi", pg.inner_text("#" + leg).strip() != "")
        for m in ["klaster", "rips", "tpa"]:
            pg.click(f"#baseMode button[data-m='{m}']")
            pg.wait_for_timeout(300)
            check(f"Mode warna 3D '{m}' aktif dan legenda terisi", pg.get_attribute(f"#baseMode button[data-m='{m}']", "aria-pressed") == "true" and pg.inner_text("#leg3d").strip() != "")

        # 10. Menara 3D: batang merah = timbulan total, batang neon = bagian terkelola (keduanya berdiri di tanah)
        check("WebGL tersedia untuk uji 3D", pg.evaluate("APP.HAS_GL"))
        g = pg.evaluate("(() => { const o = APP.gl.ch3d.getOption(); return [o.series[0].data.map(d => [d.name, d.value[2]]), o.series[1].data.map(d => [d.name, d.value[2]])]; })()")
        mk = {n: v for n, v in g[0]}; uk = {n: v for n, v in g[1]}
        kk = kab.set_index("kab")
        check("3D: 15 menara", len(mk) == 15 and len(uk) == 15)
        check("3D: bagian terkelola = timbulan × % terkelola (±0,001)", all(abs(mk[n] - kk.loc[n, "timbulan26_tpd"] * kk.loc[n, "terkelola26_pct"] / 100) < 1e-3 for n in mk))
        check("3D: tinggi menara = timbulan 2026 (±0,001)", all(abs(uk[n] - kk.loc[n, "timbulan26_tpd"]) < 1e-3 for n in uk))
        check("3D: bagian merah (total − neon) = CSV tak_terkelola26_tpd (±0,001)", all(abs(uk[n] - mk[n] - kk.loc[n, "tak_terkelola26_tpd"]) < 1e-3 for n in uk))
        check("3D: menara tidak memakai stack (tidak didukung geo3D)", pg.evaluate("APP.gl.ch3d.getOption().series.every(s => !s.stack)"))
        import io
        from PIL import Image
        im = Image.open(io.BytesIO(pg.locator("#ch3d").screenshot())).convert("RGB")
        cols = len(set(im.resize((120, 90)).tobytes()[i:i + 3] for i in range(0, 120 * 90 * 3, 3)))
        check(f"3D benar-benar tergambar (variasi warna {cols})", cols > 200)
        pg.click("#presets button[data-id='S2b']")
        pg.wait_for_timeout(600)
        gs = pg.evaluate("Object.fromEntries(APP.gl.ch3dSim.getOption().series[0].data.map(d => [d.name, d.value[2]]))")
        bl_t = kk.loc["Bandar Lampung", "timbulan26_tpd"]
        check(f"3D simulasi S2·50: terkelola Bandar Lampung = {idf(bl_t * 0.5)} t/hari", abs(gs["Bandar Lampung"] - bl_t * 0.5) < 1e-3)
        check("3D simulasi: daerah non-prioritas tidak berubah", all(abs(gs[n] - kk.loc[n, "timbulan26_tpd"] * kk.loc[n, "terkelola26_pct"] / 100) < 1e-3 for n in gs if n not in top3.kab.tolist()))
        pg.click("#presets button[data-id='S0']")
        pg.wait_for_timeout(400)

        # 10b. Ruang tipe daerah 3D: koordinat = data (kepadatan, % terkelola, tak terkelola)
        pts = pg.evaluate("APP.gl.ch3dCluster.getOption().series.filter(s => s.type === 'scatter3D').flatMap(s => s.data.map(d => [d.name, d.value]))")
        pm = {n: v for n, v in pts}
        check("3D klaster: 15 titik", len(pm) == 15)
        check("3D klaster: koordinat = kepadatan, % terkelola, tak terkelola (CSV)", all(
            abs(10 ** v[0] / kk.loc[n, "kepadatan25_jiwa_km2"] - 1) < 1e-9 and abs(10 ** v[1] / kk.loc[n, "terkelola26_pct"] - 1) < 1e-9 and abs(v[2] - kk.loc[n, "tak_terkelola26_tpd"]) < 1e-9 for n, v in pm.items()))

        # 10c. Lanskap kebijakan 3D: setiap titik = rumus simulasi dihitung ulang di Python
        def sim_prov(t3, al, od):
            top = set(top3.kab)
            new = [max(r.terkelola26_pct, al, t3 if r.kab in top else 0, od if r.tpa_sipsn26 == "Open Dumping" else 0) for r in k.itertuples()]
            return sum(w * v for w, v in zip(k.timbulan26_tpd, new)) / k.timbulan26_tpd.sum()
        surf = pg.evaluate("APP.gl.ch3dSurface.getOption().series[0].data")
        check("3D lanskap: 21 × 21 titik", len(surf) == 441)
        bad = [d for d in surf if abs(d[2] - sim_prov(d[0], d[1], 0)) > 1e-6]
        check("3D lanskap: 441 titik = simulasi Python (±0,000001)", not bad, str(bad[:2]))
        cell = {(d[0], d[1]): d[2] for d in surf}
        check(f"3D lanskap: (50, 0) = {idf(csv_sc[4])}, (0, 30) = {idf(csv_sc[6])}, (0, 50) = {idf(csv_sc[7])}", idf(cell[(50, 0)]) == idf(csv_sc[4]) and idf(cell[(0, 30)]) == idf(csv_sc[6]) and idf(cell[(0, 50)]) == idf(csv_sc[7]))
        check("3D lanskap: semua daerah 100% → provinsi 100%", abs(cell[(0, 100)] - 100) < 1e-9)

        # 10d. Peta 3D tahun 2023 (Kepgub Tabel 2.1, versi KLH)
        pg.click("#yr3d button[data-y='2023']")
        pg.wait_for_timeout(500)
        g23 = pg.evaluate("(() => { const o = APP.gl.ch3d.getOption(); return [o.series[0].data.map(d => [d.name, d.value[2]]), o.series[1].data.map(d => [d.name, d.value[2]])]; })()")
        m23 = dict(g23[0]); t23 = dict(g23[1]); kx = k.set_index("kab")
        check("3D 2023: tinggi = timbulan 2023 (±0,001)", all(abs(t23[n] - kx.loc[n, "timbulan23_tpd"]) < 1e-3 for n in t23))
        check("3D 2023: neon = timbulan 2023 × % terkelola KLH 2023 (±0,001)", all(abs(m23[n] - kx.loc[n, "timbulan23_tpd"] * kx.loc[n, "terkelola23_klh_pct"] / 100) < 1e-3 for n in m23))
        check(f"3D 2023: keterangan memuat {idf(E['pct23'])}%", idf(E["pct23"]) + "%" in pg.inner_text("#msg3d"))
        pg.click("#yr3d button[data-y='2026']")
        pg.wait_for_timeout(300)

        # 10e. Tren tahunan (timelapse): titik hanya pada tahun berangka resmi, nilai = hitung ulang dari data mentah
        tr = pg.evaluate("Object.fromEntries(APP.charts.chTrend.getOption().series.map(s => [s.name, s.data.map(d => Array.isArray(d) ? d : d.value)]))")
        dl = [v for n, v in tr.items() if n.startswith("Versi DLH")][0]
        check("Tren: titik DLH hanya 2020–2023", [d[0] for d in dl] == [2020, 2021, 2022, 2023])
        check("Tren: nilai DLH = (pengurangan + penanganan) ÷ timbulan dari berkas mentah (±1e-9)", all(abs(v - DLH[y]) < 1e-9 for y, v in dl), str(dl))
        kl = tr["Versi KLH, 15 daerah"]
        check(f"Tren: KLH 2023 = {idf(E['pct23'])}, 2026 = {idf(E['pct26'])}", [d[0] for d in kl] == [2023, 2026] and abs(kl[0][1] - E["pct23"]) < 1e-9 and abs(kl[1][1] - E["pct26"]) < 1e-9)
        kx_ = tr["Versi KLH, tanpa Lampung Selatan"]
        check("Tren: tanpa Lampung Selatan = hitung ulang", abs(kx_[0][1] - E["pct23_x"]) < 1e-9 and abs(kx_[1][1] - E["pct26_x"]) < 1e-9)
        tg = [v for n, v in tr.items() if n.startswith("Jalur ke target")][0]
        check("Tren: jalur target berakhir 100% pada 2029", tg[-1][0] == 2029 and abs(tg[-1][1] - 100) < 1e-9)
        pc = [v for n, v in tr.items() if n.startswith("Jika laju")][0]
        check(f"Tren: proyeksi laju 2029 = {idf(E['pct26'] + E['hist'] * 3)}%", abs(pc[-1][1] - (E["pct26"] + E["hist"] * 3)) < 1e-9)
        check("Tren: tidak ada titik data 2024–2025", not any(d[0] in (2024, 2025) for n, v in tr.items() if not n.startswith(("Jalur", "Jika")) for d in v))
        check(f"Tren: selisih 2023 = {idf(DLH[2023] - E['pct23'])} poin tertulis", f"selisih {idf(DLH[2023] - E['pct23'])} poin" in pg.inner_text("#kemajuan"))
        pg.fill("#rngTrend", "2022")
        pg.dispatch_event("#rngTrend", "input")
        pg.wait_for_timeout(300)
        tr22 = pg.evaluate("APP.charts.chTrend.getOption().series.map(s => s.data.length)")
        check("Timeline 2022: hanya 3 titik DLH, seri lain kosong", tr22[0] == 3 and sum(tr22[1:5]) == 0, str(tr22))
        check("Timeline 2022: label tahun tampil", "2022" in pg.inner_text("#yrTrend"))
        pg.click("#playTrend")
        pg.wait_for_timeout(1500)
        y_play = pg.evaluate("APP.S.tlYear")
        check(f"Tombol putar melanjutkan dari 2022 (kini {y_play})", 2023 <= y_play <= 2024)
        pg.click("#playTrend")
        pg.fill("#rngTrend", "2029")
        pg.dispatch_event("#rngTrend", "input")

        # 10f. Grafik lereng 2023 vs 2026 per daerah
        sl = pg.evaluate("APP.charts.chSlope.getOption().series.map(s => [s.name, s.data])")
        check("Lereng: 15 garis", len(sl) == 15)
        check("Lereng: ujung = % terkelola KLH 2023 dan SIPSN 2026 (CSV)", all(abs(d[0][1] - kx.loc[n, "terkelola23_klh_pct"]) < 1e-9 and abs(d[1][1] - kx.loc[n, "terkelola26_pct"]) < 1e-9 for n, d in sl))

        # 10g. Kartu grafik: tab Tabel, CSV, tombol aksi
        n_fig = pg.evaluate("document.querySelectorAll('figure.gc[data-chart]').length")
        n_act = pg.evaluate("document.querySelectorAll('figure.gc .gc-act').length")
        check(f"Semua {n_fig} kartu grafik punya tombol aksi", n_fig >= 14 and n_act == n_fig)
        pg.click("#g-chPareto .gc-tabs button[data-view='table']")
        pg.wait_for_timeout(300)
        rows = pg.evaluate("[...document.querySelectorAll('#g-chPareto .gc-table tbody tr')].map(t => t.cells[1].innerText)")
        check("Tab Tabel Pareto: 15 baris, urutan = CSV", rows == par.kab.tolist())
        pg.click("#g-chPareto .gc-tabs button[data-view='chart']")
        csv = pg.evaluate("APP.csvOf('chPareto')").strip("\ufeff").splitlines()
        check("CSV Pareto: kepala + 15 baris data", csv[0].startswith("Urutan,Daerah") and len([l for l in csv[1:] if l and not l.startswith("#")]) == 15)
        tcsv = pg.evaluate("APP.csvOf('chTrend')")
        check("CSV tren memuat 2020 dan target 2029", "2020,Versi DLH" in tcsv and "2029,Target RPJMN,100" in tcsv)
        check("Kutipan memuat judul lengkap", "Diangkut, Bukan Dikelola: Peta Prioritas Krisis Sampah 15 Kabupaten/Kota Lampung Menuju 100% Terkelola 2029" in pg.inner_text("#citePlain"))
        check("Info data terisi 8 butir", pg.evaluate("document.querySelectorAll('#keyinfo > div').length") == 8)

        # 11. Tautan unduhan lokal ada
        hrefs = pg.evaluate("[...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => !/^(https?:|#|mailto:)/.test(h))")
        missing = [h for h in hrefs if not (ROOT / h).exists()]
        check(f"Semua {len(hrefs)} tautan lokal ada", not missing, str(missing))

        check("Tanpa error konsol", not errs, "; ".join(errs[:3]))

        # 12. Tampilan ponsel: tanpa gulir mendatar
        pg.close()
        m = b.new_page(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        m.goto(url, timeout=90000)
        m.wait_for_function("window.APP_READY === true", timeout=20000)
        m.wait_for_timeout(600)
        sw = m.evaluate("[document.documentElement.scrollWidth, window.innerWidth]")
        check(f"Ponsel 390 px: lebar halaman {sw[0]} ≤ {sw[1]}", sw[0] <= sw[1] + 1)
        b.close()
    srv.shutdown()

    ok = sum(r[1] for r in results)
    for name, passed, detail in results:
        print(("LULUS " if passed else "GAGAL ") + name + (f"  [{detail}]" if detail and not passed else ""))
    print(f"\n{ok}/{len(results)} uji lulus")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
