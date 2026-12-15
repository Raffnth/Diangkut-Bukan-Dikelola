# Dataset: Diangkut, Bukan Dikelola

Katalog data untuk dashboard **"Diangkut, Bukan Dikelola: Peta Prioritas Krisis Sampah 15 Kabupaten/Kota Lampung Menuju 100% Terkelola 2029"**.
Tim Tree Frog, Politeknik Siber dan Sandi Negara. AI & Coding Dashboard Challenge, Festival & Expo Sains Data Nasional 2026 (subtema Lingkungan).

Seluruh angka berasal dari sumber resmi pemerintah. Tidak ada data sintetis atau data buatan. Berkas mentah disimpan apa adanya, dan setiap angka pada dashboard dapat ditelusuri ke berkas mentah lewat skrip yang ada di repositori ini.

## Ringkasan

| Item | Isi |
|---|---|
| Cakupan wilayah | 15 kabupaten/kota Provinsi Lampung; peringkat nasional memakai 38 provinsi |
| Tahun | 2020–2023 (total provinsi, dua versi resmi untuk 2023), 2026 (SIPSN, terbaru); proyeksi 2027–2029 adalah hitungan target/laju, bukan data |
| Tahun yang sengaja kosong | 2024 dan 2025 (tidak ada angka resmi terbuka) |
| Diakses | 13–14 Desember 2026 (WIB) |
| Berkas mentah | 12 berkas CSV di `analisis/01_raw/` |
| Berkas olahan | 9 berkas CSV + 1 GeoJSON di `data/` (salinan identik dari `analisis/03_output/`) |
| Kamus data | `data/kamus_data.csv` (29 kolom: definisi, satuan, sumber, tahun) |

## Cara membaca repositori

```
analisis/01_raw/      data mentah dari sumber resmi, tidak diubah
analisis/03_output/   hasil olah data (sumber berkas di data/)
data/                 berkas yang dibaca dashboard
scripts/build_data.py membangun assets/data.js dari berkas di atas, dengan uji aritmetika (assert)
scripts/test_dashboard.py  94 uji otomatis: angka di dashboard = angka di CSV
```

## 1. Data mentah (`analisis/01_raw/`)

| Berkas | Isi | Sumber resmi |
|---|---|---|
| `sipsn2026_lampung_detail_raw.csv` | 15 kab/kota Lampung, 20 kolom: timbulan, terkelola, TPA, bank sampah | SIPSN KLH/BPLH, sampahnasional.kemenlh.go.id (Update 2026) |
| `sipsn2026_lampung_rawdata_ekstra.csv` | ton terkelola per hari, status PSEL/RDF, jumlah MRF aktif | SIPSN KLH/BPLH, halaman yang sama |
| `sipsn2026_nasional_520baris_raw.csv` | 520 baris nasional (provinsi, jenis TPA, timbulan, % terkelola) | SIPSN KLH/BPLH |
| `kepgub2025_tabel2_1_klh2023_raw.csv` | capaian kinerja versi KLH, data 2023 | Kepgub Lampung No. G/146/V.10/HK/2025, Tabel 2.1 |
| `kepgub2025_tabel2_2_dlh2023_raw.csv` | capaian versi DLH Provinsi Lampung, data 2023 | Kepgub yang sama, Tabel 2.2 |
| `kepgub2025_tabel2_3_kondisi_tpa2024_raw.csv` | kondisi TPA 2024: jenis di dokumen vs metode aktual | Kepgub yang sama, Tabel 2.3 |
| `kepgub2025_tabelL3_rencana_fasilitas_raw.csv` | rencana TPS3R/TPST 2025–2029 | Kepgub yang sama, Lampiran L.3 |
| `dlh_lampung_grafik_2020_2022_total_provinsi_raw.csv` | total provinsi 2020–2022: timbulan, pengurangan, penanganan | DLH Provinsi Lampung, laman grafik (lihat catatan) |
| `bps_penduduk_kepadatan_kabkota_2025_2026_official.csv` | penduduk dan kepadatan | BPS Provinsi Lampung |
| `bps_persen_miskin_kabkota_2025_2026_official.csv` | persentase penduduk miskin | BPS Provinsi Lampung |
| `bps_pdrb_kapita_adhb_kabkota_2023_2025_official.csv` | PDRB per kapita ADHB | BPS Provinsi Lampung |
| `bps_lampung_kabkota_raw.csv` | luas wilayah dan proyeksi penduduk | Kepmendagri 100.1.1-6117/2022 via RKPD Provinsi Lampung 2026 |

Alamat tautan lengkap, tanggal akses, cara pengambilan, dan hasil uji tiap berkas ada di [`analisis/SUMBER_DATA.md`](analisis/SUMBER_DATA.md).

## 2. Data olahan (`data/`)

| Berkas | Isi | Baris |
|---|---|---|
| `dashboard_kabkota.csv` | indikator utama per kab/kota: timbulan, terkelola, tak terkelola, klaster, prioritas | 15 |
| `dashboard_pareto.csv` | urutan tak terkelola, porsi, dan kumulatif (Pareto) | 15 |
| `dashboard_keandalan_data.csv` | perbandingan versi KLH vs DLH 2023 dan SIPSN 2026 per daerah | 15 |
| `dashboard_simulasi_skenario.csv` | hasil skenario simulasi capaian provinsi | 8 |
| `tren_capaian_provinsi.csv` | seri capaian provinsi (DLH 2020–2023, KLH 2023, SIPSN 2026) | 6 |
| `peringkat_provinsi_sipsn2026.csv` | peringkat 38 provinsi | 38 |
| `analisis_korelasi_spearman.csv` | korelasi Spearman dengan selang kepercayaan 95% | 12 |
| `kamus_data.csv` | definisi, satuan, sumber, dan tahun tiap kolom | 29 |
| `lampung_kabkota_geoboundaries2020.geojson` | batas kab/kota untuk peta 3D | 15 poligon |

`analisis/03_output/uji_klaster.csv` memuat uji ketahanan klaster.

## 3. Pemeriksaan keabsahan data

- Jumlah baris SIPSN (520) sama dengan jumlah entri di halaman sumber; total timbulan nasional sesuai ringkasan halaman.
- Di Tabel 2.1 Kepgub, pengurangan + penanganan = terkelola pada 15 dari 15 baris, dan persentase terkelola tertimbang 15,51% sama dengan angka di teks dokumen.
- Di data SIPSN 2026, persentase terkelola + belum terkelola = 100 pada 15 dari 15 baris.
- Seri DLH 2020–2022: ton/hari = ton/tahun ÷ 365, dan persentase pengurangan serta penanganan = ton ÷ timbulan (9 dari 9 cocok pada pembulatan sumber).
- Angka kunci dihitung ulang terpisah dari berkas mentah dan cocok dengan dashboard; 94 uji otomatis di `scripts/test_dashboard.py` menjaga kecocokan itu.

## 4. Keterbatasan data (dinyatakan terbuka)

- Seri per kab/kota 2020–2022 dan seluruh angka 2024–2025 tidak tersedia secara terbuka. Dashboard dan video tidak mengisi tahun-tahun tersebut.
- Dua versi resmi 2023 berbeda: KLH 15,51% (TPA open dumping tidak dihitung sebagai penanganan) dan DLH 36,94% (jumlah 15 kab/kota; total hitungan DLH yang tercetak di dokumen 40,64%). Selisih 21,4 poin ini adalah dasar judul karya.
- Laman DLH Provinsi Lampung untuk 2020–2022 kini menampilkan "Akses Terbatas" (jaringan intra-pemerintah), sehingga tiga titik itu dibaca dari salinan teks laman di indeks mesin pencari. Kecocokan hitungnya diuji (9/9), tetapi konfirmasi resmi dari DLH masih dianjurkan.
- Komposisi sampah per kab/kota dan data historis SIPSN 2021–2025 per kab/kota tidak tersedia pada sumber yang dapat diakses.
- Target 100% pada 2029 bersumber dari Perpres 12/2025 tentang RPJMN 2025–2029 (disampaikan KLH/BPLH). Jalur 2027–2029 pada grafik adalah hitungan aritmetika, bukan data.

## 5. Penggunaan ulang dan atribusi

Kode, skrip, dan berkas olahan buatan tim dirilis dengan [Lisensi MIT](LICENSE). Hak atas data mentah tetap pada institusi penerbitnya (KLH/BPLH, Pemerintah Provinsi Lampung, BPS), sehingga setiap penggunaan ulang perlu menyebut sumber aslinya. Batas wilayah berasal dari geoBoundaries (CC BY 3.0 IGO). Font dan pustaka grafik memakai lisensinya sendiri di folder `assets/`.

Sitasi yang disarankan:

> Tim Tree Frog, Politeknik Siber dan Sandi Negara. (2026). *Diangkut, Bukan Dikelola: Peta Prioritas Krisis Sampah 15 Kabupaten/Kota Lampung Menuju 100% Terkelola 2029* [Dataset dan dashboard]. https://github.com/Raffnth/Diangkut-Bukan-Dikelola
