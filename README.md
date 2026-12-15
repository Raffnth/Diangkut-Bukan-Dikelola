# Diangkut, Bukan Dikelola

**Peta Prioritas Krisis Sampah 15 Kabupaten/Kota Lampung Menuju 100% Terkelola 2029**

Tim Tree Frog · Politeknik Siber dan Sandi Negara
AI & Coding Dashboard Challenge, Festival & Expo Sains Data Nasional 2026 (subtema Lingkungan)

Dashboard ini adalah halaman web statis: HTML, CSS, JavaScript, Apache ECharts, dan ECharts GL (untuk visual 3D), ditambah font Newsreader (judul), Archivo (angka), dan IBM Plex Sans (teks), semuanya disimpan lokal. Tidak butuh server, basis data, atau CDN, jadi bisa dibuka dari GitHub Pages maupun langsung dari komputer. Visual 3D membutuhkan WebGL, yang tersedia di semua peramban modern; tanpa WebGL, dashboard otomatis menampilkan grafik 2D pengganti.

## Isi dashboard

Tata letaknya mengikuti gaya publikasi data internasional: kepala artikel dengan penulis dan tautan kutipan, daftar isi melekat di kiri, judul bagian berupa kalimat temuan, dan **kartu grafik** yang seragam. Setiap kartu grafik punya:

- tab **Grafik/3D** dan **Tabel** (tabel memakai angka yang sama dengan grafiknya dan bisa diurutkan);
- tombol **CSV**, **Gambar** (PNG lengkap dengan judul dan sumber), **Bagikan** (salin tautan ke grafik), dan **Layar penuh**;
- baris sumber data dan tautan ke bagian metode.


| Bagian | Isi | Insight / rekomendasi |
|---|---|---|
| Ringkasan eksekutif | Judul berbasis data, peta menara 3D yang bisa diputar 360° (tinggi = timbulan; neon = terkelola, merah = tak terkelola), 8 KPI dengan mikro-visual, strip Data → Insight → Solusi | Ringkasan semua |
| Di mana masalahnya | Pareto dengan garis kumulatif, 4 peta kecil (% terkelola, operasi TPA, RIPS, bank sampah) | Insight 1, 2 |
| Dari tahun ke tahun | Timelapse capaian 2020–2029 dengan tombol putar (titik hanya pada tahun berangka resmi), grafik lereng 2023 vs 2026 per daerah, peringkat 38 provinsi; peta menara 3D bisa diputar dari 2023 ke 2026 | Insight 3 |
| Diangkut, bukan dikelola | Dua versi resmi capaian 2023, label TPA vs lapangan, timbulan per kapita | Insight 5 |
| Akar masalah | Korelasi Spearman dengan IK 95% bootstrap, 4 klaster daerah, ruang tipe daerah 3D yang bisa diputar ke segala arah | Insight 4 |
| Simulasi 2029 | 7 skenario siap pakai, 3 slider what-if, menara 3D yang berubah mengikuti skenario, lanskap kebijakan 3D (capaian provinsi untuk setiap kombinasi target) | — |
| Rekomendasi | R1–R4, langkah untuk 3 daerah prioritas, peta pemangku kepentingan | R1–R4 |
| Data & metode | Tentang data ini, sumber, metode, keterbatasan, kamus data, uji klaster, unduhan, pernyataan penggunaan AI | — |
| Kutip & gunakan ulang | Kutipan teks dan BibTeX yang bisa disalin | — |
| Profil daerah | Profil lengkap tiap kab/kota, dibuka dengan klik di grafik, peta, atau tabel | — |

**Filter global:**

- Sakelar "Sertakan Lampung Selatan" (angkanya belum terverifikasi).
- Pilihan klaster K1–K4.
- Pilihan profil daerah.

## Menayangkan di GitHub Pages (gratis, tautan permanen)

1. Buat repositori **publik** baru di GitHub, misalnya `diangkut-bukan-dikelola`.
2. Unggah **seluruh isi folder ini**, termasuk `index.html`, `assets/`, `data/`, `analisis/`, dan `scripts/`.
   - Cara tanpa terminal: di halaman repositori pilih *Add file → Upload files*, lalu seret semua isi folder.
   - Cara dengan terminal: `git init`, `git add .`, `git commit -m "dashboard"`, lalu `git push`.
3. Buka *Settings → Pages*. Pada *Build and deployment*, pilih *Source: Deploy from a branch*, *Branch: `main`*, folder *`/ (root)`*, lalu *Save*.
4. Tunggu 1–2 menit. Dashboard tayang di `https://<nama-pengguna>.github.io/diangkut-bukan-dikelola/`.
5. Buat ulang PDF dengan tautan tersebut tercetak di halaman pertama:
   `python scripts/export_pdf.py --url https://<nama-pengguna>.github.io/diangkut-bukan-dikelola/`

Tautan harus tetap aktif sampai pengumuman pemenang, jadi jangan hapus atau ganti nama repositorinya.

## Membuka di komputer sendiri

Jalankan `python -m http.server 8000` di folder ini, lalu buka `http://localhost:8000`. Membuka `index.html` dengan klik dua kali juga bisa, tetapi beberapa peramban membatasi tombol unduh dari `file://`.

## Struktur dan alur data

```
analisis/01_raw/          data mentah dari sumber resmi, disimpan apa adanya
analisis/analisis_sampah_lampung.ipynb   pipeline 1_load → 2_clean → 3_indikator → 4_cluster → 5_analisis → 6_export
analisis/03_output/       tabel hasil analisis (keluaran notebook)
data/lampung_kabkota_geoboundaries2020.geojson   batas 15 kab/kota (geoBoundaries)
scripts/build_data.py     03_output + GeoJSON → assets/data.js (tidak ada angka yang diketik manual)
assets/app.js             semua perhitungan, grafik, filter, simulasi, profil
scripts/test_dashboard.py uji otomatis: angka di dashboard dan semua objek 3D = hitung ulang Python dari CSV
scripts/export_pdf.py     ekspor PDF satu bagian per halaman (vektor)
scripts/render_timelapse.py  rekam media/timelapse_sampah_lampung_2020_2029.mp4 dari dashboard (1920×1080, 30 fps)
media/                    video timelapse untuk demo dan unduhan
```

**Memperbarui data:**

1. Jalankan notebook.
2. Jalankan `python scripts/build_data.py`.
3. Jalankan `python scripts/test_dashboard.py`; semua uji harus **LULUS**.
4. Jalankan `python scripts/export_pdf.py`.
5. Bila tren berubah, rekam ulang video: `python scripts/render_timelapse.py` (butuh ffmpeg).

Untuk uji dan ekspor PDF, pasang dulu kebutuhannya dengan `pip install pandas playwright pypdf` lalu `playwright install chromium`.

## Sumber data (diakses 13 Desember 2026)

- SIPSN Kementerian Lingkungan Hidup/BPLH, data terverifikasi update 2026: https://sampahnasional.kemenlh.go.id/
- Keputusan Gubernur Lampung No. G/146/V.10/HK/2025, Tabel 2.1, 2.2, 2.3, dan Lampiran L.3
- DLH Provinsi Lampung, laman Grafik Timbulan/Pengurangan/Penanganan Sampah: total provinsi 2020–2022 (laman kini hanya dapat dibuka dari jaringan intra Pemprov; lihat `analisis/SUMBER_DATA.md`)
- Target 100% sampah terkelola 2029: Perpres 12/2025 tentang RPJMN 2025–2029 (siaran pers KLH/BPLH)
- BPS Provinsi Lampung, tabel resmi penduduk, kemiskinan, dan PDRB per kapita
- geoBoundaries IDN ADM2 (BPS, WFP, OCHA ROAP), lisensi CC BY 3.0 IGO. Batas wilayah bersifat indikatif.

Rincian cara pengambilan dan uji setiap tabel ada di `analisis/SUMBER_DATA.md`. Temuan lengkap ada di `analisis/REPORT.md`.

## Lisensi pihak ketiga

- Apache ECharts 5.6.0, Apache License 2.0 (`assets/ECHARTS_LICENSE.txt`)
- ECharts GL 2.0.9, BSD 3-Clause (`assets/ECHARTS_GL_LICENSE.txt`)
- Font Newsreader, SIL Open Font License 1.1 (`assets/fonts/NEWSREADER_LICENSE_OFL.txt`)
- Font Archivo, SIL Open Font License 1.1 (`assets/fonts/ARCHIVO_LICENSE_OFL.txt`)
- Font IBM Plex Sans, SIL Open Font License 1.1 (`assets/fonts/IBM_PLEX_LICENSE_OFL.txt`)
- Batas wilayah dari geoBoundaries, CC BY 3.0 IGO; atribusi tercantum di dashboard

## Pernyataan penggunaan AI

Tim menggunakan asisten AI (Claude, Anthropic) untuk membantu menelusuri sumber, menulis kode analisis dan dashboard, serta menyusun draf teks. Seluruh angka berasal dari sumber resmi yang tercantum dan dihitung oleh kode di repositori ini.
