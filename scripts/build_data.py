"""Bangun assets/data.js untuk dashboard dari tabel hasil analisis.

Semua angka dashboard berasal dari berkas di analisis/03_output/ (keluaran notebook
analisis/analisis_sampah_lampung.ipynb) dan analisis/01_raw/ (data mentah sumber resmi).
Tidak ada angka yang diketik manual di skrip ini maupun di app.js.

Jalankan dari folder mana saja:  python scripts/build_data.py
"""
import json
import math
from datetime import datetime, timezone, timedelta
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "analisis" / "03_output"
RAW_DIR = ROOT / "analisis" / "01_raw"



def ring_area(r):
    return 0.5 * sum(r[i][0] * r[i + 1][1] - r[i + 1][0] * r[i][1] for i in range(len(r) - 1))


def inside(pt, ring):
    x, y = pt; c = False
    for i in range(len(ring) - 1):
        (x1, y1), (x2, y2) = ring[i], ring[i + 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def seg_dist(p, a, b, k):
    """Jarak titik-ruas dengan bujur diskalakan cos(lintang) (k)."""
    px, py, ax, ay, bx, by = p[0] * k, p[1], a[0] * k, a[1], b[0] * k, b[1]
    dx, dy = bx - ax, by - ay
    t = 0 if dx == dy == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)


def inner_point(geom):
    """Titik terdalam (pole of inaccessibility) poligon terluas: pencarian grid bertahap.
    Dipakai untuk menaruh menara 3D di dalam wilayah, juga untuk wilayah memanjang/berlekuk."""
    polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
    poly = max(polys, key=lambda pl: abs(ring_area(pl[0])))
    outer = poly[0]
    xs, ys = [q[0] for q in outer], [q[1] for q in outer]
    k = math.cos(math.radians(sum(ys) / len(ys)))
    segs = [(r[i], r[i + 1]) for r in poly for i in range(len(r) - 1)]
    def score(pt):
        if not inside(pt, outer) or any(inside(pt, h) for h in poly[1:]):
            return -1
        return min(seg_dist(pt, a, b, k) for a, b in segs)
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    best, bs = None, -1
    for _ in range(4):
        n = 28
        for i in range(n + 1):
            for j in range(n + 1):
                pt = (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / n)
                sc = score(pt)
                if sc > bs:
                    best, bs = pt, sc
        wx, wy = (x1 - x0) / 6, (y1 - y0) / 6
        x0, x1, y0, y1 = best[0] - wx, best[0] + wx, best[1] - wy, best[1] + wy
    return [round(best[0], 4), round(best[1], 4)]


def records(df):
    """DataFrame -> list of dict; NaN menjadi None agar JSON valid."""
    out = []
    for row in df.to_dict(orient="records"):
        clean = {}
        for k, v in row.items():
            if isinstance(v, float) and math.isnan(v):
                v = None
            elif hasattr(v, "item"):  # tipe numpy
                v = v.item()
            clean[k] = v
        out.append(clean)
    return out


def num_id(s):
    """'1.625.127,31' -> 1625127.31 (format angka Indonesia di tabel Kepgub)."""
    return float(str(s).replace(".", "").replace(",", "."))


def tren_provinsi(kab):
    """Seri capaian provinsi lintas tahun, hanya dari angka yang tercetak di sumber resmi.

    - 2020–2022: total provinsi di laman Grafik Timbulan/Pengurangan/Penanganan Sampah DLH Provinsi Lampung
      (dlh.lampungprov.go.id). Laman kini hanya dapat dibuka dari jaringan intra Pemprov; angka dibaca dari
      salinan indeks mesin pencari (14 Des 2026) dan diuji di bawah: ton/hari = ton/tahun ÷ 365 dan
      persen = ton ÷ timbulan, 9 dari 9 cocok pada pembulatan sumber.
    - 2023 versi DLH: jumlah 15 baris Kepgub Tabel 2.2 (= baris "Total Berdasarkan SIPSN").
    - 2023 versi KLH dan 2026 SIPSN dihitung di app.js dari data per kab/kota (bisa dengan/tanpa Lampung Selatan).
    Tidak ada interpolasi: tahun tanpa angka resmi tidak diberi nilai.
    """
    d = pd.read_csv(RAW_DIR / "dlh_lampung_grafik_2020_2022_total_provinsi_raw.csv", sep=";", dtype=str)
    for c in d.columns[1:]:
        d[c] = d[c].str.replace(",", "").astype(float)
    for _, r in d.iterrows():
        A = r["total_timbulan_ton_tahun"]
        assert abs(A / 365 - r["total_timbulan_ton_hari"]) < 0.006, r["tahun"]
        assert abs(r["total_pengurangan_ton_tahun"] / A * 100 - r["persen_pengurangan"]) < 0.006, r["tahun"]
        assert abs(r["total_penanganan_ton_tahun"] / A * 100 - r["persen_penanganan"]) < 0.006, r["tahun"]
    rows = [{
        "tahun": int(r["tahun"]), "versi": "DLH",
        "timbulan_ton_tahun": r["total_timbulan_ton_tahun"],
        "pengurangan_pct": r["total_pengurangan_ton_tahun"] / r["total_timbulan_ton_tahun"] * 100,
        "penanganan_pct": r["total_penanganan_ton_tahun"] / r["total_timbulan_ton_tahun"] * 100,
        "sumber": "DLH Provinsi Lampung, laman Grafik Timbulan/Pengurangan/Penanganan Sampah (total provinsi)",
    } for _, r in d.iterrows()]

    t2 = pd.read_csv(RAW_DIR / "kepgub2025_tabel2_2_dlh2023_raw.csv", sep=";", dtype=str)
    A_, B_, C_ = "Timbulan (ton/tahun) A", "Pengurangan (ton/tahun) B", "Penanganan (ton/tahun) C"
    s15 = t2[t2["No"].str.fullmatch(r"\d+", na=False)]
    assert len(s15) == 15
    A, B, C = (s15[c].map(num_id).sum() for c in (A_, B_, C_))
    tot = t2.set_index("No")
    assert abs(A - num_id(tot.loc["TOTAL_SIPSN", A_])) < 0.01, "jumlah 15 baris != Total Berdasarkan SIPSN"
    rows.append({"tahun": 2023, "versi": "DLH", "timbulan_ton_tahun": A, "pengurangan_pct": B / A * 100,
                 "penanganan_pct": C / A * 100,
                 "sumber": "Kepgub Lampung G/146/V.10/HK/2025 Tabel 2.2 (jumlah 15 kab/kota = baris Total Berdasarkan SIPSN)"})
    for r in rows:
        r["terkelola_pct"] = r["pengurangan_pct"] + r["penanganan_pct"]
    hit = tot.loc["TOTAL_DLH"]
    alt = {"tahun": 2023, "timbulan_ton_tahun": num_id(hit[A_]),
           "terkelola_pct": (num_id(hit[B_]) + num_id(hit[C_])) / num_id(hit[A_]) * 100,
           "label": "Total Hitungan DLH Provinsi Lampung (Kepgub Tabel 2.2)"}

    # Cek silang KLH 2023 dari tabel mentah 2.1 terhadap tabel kab/kota hasil notebook
    t1 = pd.read_csv(RAW_DIR / "kepgub2025_tabel2_1_klh2023_raw.csv", sep=";", dtype=str)
    t1 = t1[t1["No"].str.fullmatch(r"\d+", na=False)]
    w = t1["Timbulan Sampah (Ton/Hari)"].map(num_id)
    p = t1["% Sampah Terkelola"].str.replace("%", "").map(num_id)
    klh23_raw = (w * p).sum() / w.sum()
    klh23_kab = (kab["timbulan23_tpd"] * kab["terkelola23_klh_pct"]).sum() / kab["timbulan23_tpd"].sum()
    assert abs(klh23_raw - klh23_kab) < 1e-6, (klh23_raw, klh23_kab)

    out = pd.DataFrame(rows)[["tahun", "versi", "timbulan_ton_tahun", "pengurangan_pct", "penanganan_pct", "terkelola_pct", "sumber"]]
    klh = pd.DataFrame([
        {"tahun": 2023, "versi": "KLH", "timbulan_ton_tahun": w.sum() * 365, "pengurangan_pct": None, "penanganan_pct": None,
         "terkelola_pct": klh23_raw, "sumber": "Kepgub Lampung G/146/V.10/HK/2025 Tabel 2.1 (versi KLH, open dumping tidak dihitung)"},
        {"tahun": 2026, "versi": "KLH", "timbulan_ton_tahun": kab["timbulan26_tpd"].sum() * 365, "pengurangan_pct": None, "penanganan_pct": None,
         "terkelola_pct": (kab["timbulan26_tpd"] * kab["terkelola26_pct"]).sum() / kab["timbulan26_tpd"].sum(),
         "sumber": "SIPSN KLH, data terverifikasi update 2026"},
    ])
    out = pd.concat([out, klh], ignore_index=True)
    out.to_csv(OUT_DIR / "tren_capaian_provinsi.csv", index=False, float_format="%.4f")
    return {"dlh": records(pd.DataFrame(rows)), "dlh2023_alt": alt}


def main():
    kab = pd.read_csv(OUT_DIR / "dashboard_kabkota.csv")
    kea = pd.read_csv(OUT_DIR / "dashboard_keandalan_data.csv")
    kor = pd.read_csv(OUT_DIR / "analisis_korelasi_spearman.csv")
    sim = pd.read_csv(OUT_DIR / "dashboard_simulasi_skenario.csv")
    prov = pd.read_csv(OUT_DIR / "peringkat_provinsi_sipsn2026.csv")
    uji = pd.read_csv(OUT_DIR / "uji_klaster.csv")
    kamus = pd.read_csv(OUT_DIR / "kamus_data.csv")
    tpa = pd.read_csv(RAW_DIR / "kepgub2025_tabel2_3_kondisi_tpa2024_raw.csv", sep=";", dtype=str)
    geo = json.loads((ROOT / "data" / "lampung_kabkota_geoboundaries2020.geojson").read_text(encoding="utf-8"))

    # Kolom keandalan yang belum ada di tabel utama
    extra_cols = ["kab", "timbulan23_tpd", "penanganan23_klh_pct", "penanganan23_dlh_pct", "diangkut_tpa23_pct",
                  "tpa_beda_dokumen_vs_aktual", "beda_label_sipsn26_vs_aktual_dlh24", "status_verifikasi_dlh",
                  "timbulan_faktor_standar", "selisih_dlh_vs_klh23_pp", "perubahan_klh23_ke_sipsn26_pp"]
    kab = kab.merge(kea[extra_cols], on="kab", how="left", validate="one_to_one")

    # Daftar TPA per daerah (Kepgub Tabel 2.3, kondisi 2024), nama kab diseragamkan
    tpa["kab"] = (tpa["Kabupaten/Kota"].str.replace(r"^(Kabupaten|Kab\.?|Kota)\s+", "", regex=True)
                  .str.replace("Tulangbawang", "Tulang Bawang").str.strip())
    tpa_list = {}
    for _, r in tpa.iterrows():
        tpa_list.setdefault(r["kab"], []).append({
            "nama": r["TPA"], "luas_ha": float(r["Luas (Ha)"].replace(",", ".")),
            "jenis_dokumen": r["Jenis TPA (dokumen)"].replace("Controll", "Controlled"),
            "operasi_aktual": r["Metode operasional (aktual)"].replace("Controll", "Controlled"),
        })
    kab["tpa_daftar"] = kab["kab"].map(lambda k: tpa_list.get(k, []))
    pusat = {f["properties"]["kab"]: inner_point(f["geometry"]) for f in geo["features"]}
    kab["pusat"] = kab["kab"].map(pusat)

    # Pemeriksaan konsistensi sebelum menulis
    assert len(kab) == 15 and kab["kab"].is_unique, "harus 15 kab/kota unik"
    assert set(kab["kab"]) == {f["properties"]["kab"] for f in geo["features"]}, "nama peta != nama data"
    assert set(tpa_list) <= set(kab["kab"]), set(tpa_list) - set(kab["kab"])
    assert len(prov) == 38 and prov["provinsi"].is_unique
    assert set(kamus["kolom"]) >= set(pd.read_csv(OUT_DIR / "dashboard_kabkota.csv").columns)

    wib = timezone(timedelta(hours=7))
    data = {
        "meta": {
            "judul": "Diangkut, Bukan Dikelola",
            "subjudul": "Peta Prioritas Krisis Sampah 15 Kabupaten/Kota Lampung Menuju 100% Terkelola 2029",
            "tim": "Tree Frog",
            "kampus": "Politeknik Siber dan Sandi Negara",
            "lomba": "AI & Coding Dashboard Challenge — Festival & Expo Sains Data Nasional 2026",
            "tanggal_akses_data": "13 Desember 2026",
            "dibangun": datetime.now(wib).strftime("%d-%m-%Y %H:%M WIB"),
            "target_tahun": 2029,
            "target_pct": 100,
            "tahun_dasar": 2026,
            "tahun_banding": 2023,
            "daerah_anomali": "Lampung Selatan",
        },
        "kab": records(kab),
        "tren": tren_provinsi(kab),
        "provinsi": records(prov),
        "korelasi": records(kor),
        "skenario": records(sim),
        "uji_klaster": records(uji),
        "kamus": records(kamus),
        "geo": geo,
    }
    js = "// Dibangkitkan otomatis oleh scripts/build_data.py — jangan disunting manual.\nwindow.DASH = " + \
        json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":")) + ";\n"
    (ROOT / "assets" / "data.js").write_text(js, encoding="utf-8")

    # Salinan CSV untuk tombol unduh di dashboard
    dl = ROOT / "data"
    for f in ["dashboard_kabkota.csv", "dashboard_keandalan_data.csv", "dashboard_pareto.csv",
              "dashboard_simulasi_skenario.csv", "analisis_korelasi_spearman.csv", "kamus_data.csv",
              "peringkat_provinsi_sipsn2026.csv", "tren_capaian_provinsi.csv"]:
        (dl / f).write_bytes((OUT_DIR / f).read_bytes())
    print(f"assets/data.js ditulis: {len(js) / 1024:.0f} KB; {len(kab)} kab/kota, {len(prov)} provinsi, "
          f"{sum(len(v) for v in tpa_list.values())} TPA")


if __name__ == "__main__":
    main()
