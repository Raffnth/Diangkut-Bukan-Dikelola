# SUMBER DATA — Tahap 1 (Fondasi)
Diakses: 13 Desember 2026 (WIB). Semua file di `01_raw/` disimpan apa adanya (teks sel / angka seperti tercetak di sumber), tanpa diolah.

## 1. SIPSN 2026 — Kementerian Lingkungan Hidup/BPLH
- **URL:** https://sampahnasional.kemenlh.go.id/  (label halaman: "Data Terverifikasi Update 2026")
- **File:** `sipsn2026_lampung_detail_raw.csv` (15 baris × 20 kolom, semua kolom tabel detail), `sipsn2026_nasional_520baris_raw.csv` (520 baris: provinsi, jenis TPA, timbulan, % terkelola)
- **Cara ambil:** dibaca langsung dari tabel DataTables di halaman resmi lewat browser Chrome (semua 520 entri). Timbulan memakai nilai presisi dari atribut tabel (mis. 787.28), bukan pembulatan tampilan (787 tpd).
- **Uji:** (a) 520 baris = jumlah entri di halaman; (b) total timbulan 144.157 tpd vs ringkasan halaman 35.591 + 108.567 = 144.158 tpd; (c) % terkelola nasional hitungan 24,69% = ringkasan halaman 24,69%; (d) % terkelola + % belum = 100 di 15/15 baris Lampung.
- **Catatan:** tombol "Export Excel" mengekspor statistik ringkasan; file biner tidak dapat diunduh dari lingkungan kerja ini. Tim sebaiknya tetap mengunduh Excel-nya manual sebagai arsip.

## 2. Keputusan Gubernur Lampung No. G/146/V.10/HK/2025 — Peta Jalan (Roadmap) Rencana Aksi Kolaborasi Akselerasi Penuntasan Pengelolaan Sampah 2025–2026
- **URL:** https://jdih.lampungprov.go.id/product-hukum/provinsi/11349/pdf/peta-jalan-%28roadmap%29-rencana-aksi-kolaborasi-akselerasi-penuntasan-pengelolaan-sampah-provinsi-lampung-tahun-2025-2026
- **File:**
  - `kepgub2025_tabel2_1_klh2023_raw.csv` — Tabel 2.1 Capaian Kinerja versi KLH, data 2023 ("Sumber: Diolah KLH berdasarkan SIPSN, Tahun 2024"). Catatan resmi di bawah tabel: *TPA open dumping tidak dihitung sebagai bagian capaian penanganan sampah.*
  - `kepgub2025_tabel2_2_dlh2023_raw.csv` — Tabel 2.2 versi DLH Provinsi Lampung, data 2023 (ton/tahun + status verifikasi KLHK)
  - `kepgub2025_tabel2_3_kondisi_tpa2024_raw.csv` — Tabel 2.3 kondisi TPA 2024 (jenis di dokumen vs metode operasional aktual)
  - `kepgub2025_tabelL3_rencana_fasilitas_raw.csv` — Lampiran Tabel L.3 rencana TPS3R/TPST 2025–2029
- **Cara ambil:** teks PDF dibaca dengan pembaca halaman web; Tabel 2.1 dibaca dua kali secara independen, hasil identik.
- **Uji:** Tabel 2.1 — pengurangan + penanganan = terkelola di 15/15 baris; total timbulan 4.665,48 t/hari ≈ teks dokumen ±4.666; % terkelola tertimbang **15,51% = angka di teks dokumen**. Tabel 2.2 — % pengurangan (B/A) dan % penanganan (C/A) cocok dengan hitung ulang di 15/15 baris; jumlah 15 baris = baris "Total Berdasarkan SIPSN" (1.625.127,31 ton/tahun) persis.
- **Catatan:** di Tabel 2.1, kolom "% diangkut ke TPA" dan "% terbuang" tidak selalu berjumlah 100% bersama kolom lain (definisi sumber). Dipakai apa adanya dan dibahas di panel keandalan data.

## 3. BPS Provinsi Lampung — tabel resmi (dibuka langsung di lampung.bps.go.id lewat Chrome, 13 Des 2026)
| File | Tabel BPS | Tahun | Uji |
|---|---|---|---|
| `bps_persen_miskin_kabkota_2025_2026_official.csv` | Persentase Penduduk Miskin (persen) — https://lampung.bps.go.id/id/statistics-table/2/MzYjMg==/persentase-penduduk-miskin--persen-.html (diperbarui 2 Nov 2026) | 2025 & 2026 | Nilai 2025 identik 15/15 dengan sumber sekunder sebelumnya (GoodStats/Databoks) |
| `bps_pdrb_kapita_adhb_kabkota_2023_2025_official.csv` | PDRB per Kapita ADHB Menurut Kabupaten/Kota (ribu rupiah), diperbarui 10 Mar 2026; 2025 = angka sangat sementara (**) | 2023 & 2025 | Angka 2023 di RKPD/Databoks ternyata versi lama: 6 kab/kota direvisi BPS (selisih ≤ Rp0,32 juta). **Pipeline kini memakai 2025 resmi BPS.** |
| `bps_penduduk_kepadatan_kabkota_2025_2026_official.csv` | Jumlah Penduduk, Laju Pertumbuhan, Distribusi, Kepadatan, Rasio Jenis Kelamin Menurut Kab/Kota | 2025 & 2026 | Penduduk 2025 identik 15/15 dengan proyeksi RKPD (dibulatkan 1 desimal); total 9.522,9 ribu |
| `bps_lampung_kabkota_raw.csv` | Luas wilayah (Kepmendagri 100.1.1-6117/2022, via RKPD 2026 Tabel 2.1) dan proyeksi penduduk 2 desimal (RKPD 2026 Tabel 2.11) | 2025–2026 | Jumlah luas 33.570,25 vs 33.570,26 tercetak; kolom PDRB/kemiskinan di file ini **tidak dipakai lagi** (diganti tabel resmi di atas) |

## 3b. SIPSN 2026 — data tambahan dari halaman yang sama
- **File:** `sipsn2026_lampung_rawdata_ekstra.csv` — ton sampah terkelola per hari, status PSEL/WtE, status RDF, jumlah MRF aktif.
- **Cara ambil:** dari objek data (`rawData`, 520 entri) yang dipakai peta di halaman sampahnasional.kemenlh.go.id.
- **Uji:** total ton terkelola nasional 35.590,62 t/hari = ringkasan halaman 35.591; ton terkelola ÷ timbulan × 100 = % di tabel detail (selisih maks 0,005 poin) untuk 15/15 kab/kota Lampung.

## 4. Yang TIDAK berhasil diperoleh (keterbatasan jujur)
- **Data historis SIPSN 2021–2025 per kab/kota:** halaman publik sipsn.kemenlh.go.id tidak dapat dibuka (404/galat situs) pada 13 Des 2026; datanya kini di balik login. Sebagai pengganti: data 2023 (dua versi resmi) + 2026 (versi terbaru).
- **Komposisi sampah per kab/kota:** tidak tersedia pada sumber yang dapat diakses.
- Tabel PDF Keputusan Gubernur dibaca dengan pembaca halaman web dan diverifikasi lewat uji aritmetika internal (bagian 2). Tabel BPS dan SIPSN dibaca langsung dari situs resminya lewat Chrome.
- Situs sipsn.kemenlh.go.id dicek ulang lewat Chrome pada 13 Des 2026: tetap 404 Not Found.

## 5. Temuan awal dari uji data (untuk panel keandalan data)
- Terkelola Lampung 2026 = 22.51% (bobot timbulan); **tanpa Lampung Selatan = 8.66%**. Satu angka Lampung Selatan (90,77% di 2026 vs 48,47% versi KLH 2023) sangat menentukan posisi provinsi.
- Versi DLH 2023 menghitung sampah yang diangkut ke TPA open dumping sebagai "penanganan" (Bandar Lampung 92,82%), sedangkan versi KLH 2023 tidak (0,00%). Inilah dasar resmi judul *"Diangkut, Bukan Dikelola"*.
- 8 dari 15 daerah: jenis TPA di dokumen berbeda dengan metode operasional aktual (Tabel 2.3, 2024).


## Tahap 2 — Analisis (13 Desember 2026)

**Keluaran baru di `03_output/`:**

- dashboard_kabkota.csv
- dashboard_pareto.csv
- dashboard_keandalan_data.csv
- dashboard_simulasi_skenario.csv
- analisis_korelasi_spearman.csv
- uji_klaster.csv (termasuk uji set variabel alternatif)
- kamus_data.csv

**Grafik** ada di `figures/`, dan seluruh temuan dirangkum di `REPORT.md`.

**Pemeriksaan:**

- Notebook dijalankan ulang dari awal tanpa error, dan tabel dashboard identik.
- Angka kunci dihitung ulang terpisah langsung dari `01_raw/`, dan hasilnya cocok:
  - capaian 22,51% (8,66% tanpa Lampung Selatan);
  - 3.616,5 ton/hari tak terkelola;
  - tiga daerah = 50,3%;
  - peringkat 15 dan 32 dari 38;
  - capaian 2023 15,51% (9,03% tanpa Lampung Selatan);
  - laju 25,8 vs 2,33 poin/tahun.

**Rujukan tambahan untuk rekomendasi (diakses 13 Desember 2026):**

- UU 18/2008 tentang Pengelolaan Sampah, Pasal 44 (penutupan TPA open dumping paling lama 5 tahun sejak berlaku): https://peraturan.go.id/files/UU%2018%20Tahun%202008.pdf
- Penutupan 343 TPA open dumping oleh KLH (2025): https://www.metrotvnews.com/read/kewCMQM8-menteri-lingkungan-hidup-tutup-343-tpa-open-dumping
- KLH menyelidiki 44 TPA open dumping (2026): https://lestari.kompas.com/read/2026/02/25/161700486/klh-selidiki-44-tpa-yang-masih-open-dumping-pemda-terancam-dipidana
- SNI 19-3964-1994, Metode pengambilan dan pengukuran contoh timbulan dan komposisi sampah perkotaan: https://lmsspada.kemdikbud.go.id/mod/resource/view.php?id=58425

## Tahap 3 — Seri tahunan untuk timelapse (14 Desember 2026)

### DLH Provinsi Lampung — total provinsi 2020–2022
- **Laman:** https://dlh.lampungprov.go.id/pages/grafik-timbulan-sampah, .../grafik-pengurangan-sampah, .../grafik-penanganan-sampah
- **File:** `01_raw/dlh_lampung_grafik_2020_2022_total_provinsi_raw.csv` (timbulan ton/tahun dan ton/hari, pengurangan ton/tahun dan %, penanganan ton/tahun dan %).
- **Cara ambil:** pada 14 Des 2026 laman ini menampilkan "Akses Terbatas" (hanya dari Jaringan Intra Pemerintah Provinsi Lampung), dicek lewat Chrome. Angka dibaca dari salinan teks laman di indeks mesin pencari. Rincian per kab/kota tidak terbaca; hanya baris total provinsi.
- **Uji (9/9 cocok pada pembulatan sumber):** ton/hari = ton/tahun ÷ 365 (4.467,23; 4.463,74; 4.515,23); % pengurangan = ton ÷ timbulan (5,86; 6,75; 6,75); % penanganan = ton ÷ timbulan (31,48; 32,98; 33,65). Timbulan 2022 (1.648.059,81 ton) juga dikutip sama oleh artikel Jurnal Lentera Pengabdian (Okt 2024).
- **Saran:** konfirmasi angka ke DLH Provinsi Lampung (mis. tangkapan layar resmi) sebelum final.

### Titik 2023 versi DLH
- Jumlah 15 baris Kepgub Tabel 2.2 (= baris "Total Berdasarkan SIPSN"): pengurangan 5,59% + penanganan 31,35% = 36,94%.
- Kepgub juga mencetak "Total Hitungan DLH Provinsi Lampung" 1.684.956,87 ton (6,68% + 33,96% = 40,64%). Seri timelapse memakai jumlah 15 kab/kota agar sebanding dengan tabel per daerah; angka alternatif disebut di bagian keterbatasan dashboard.

### Target 2029
- 100% sampah terkelola pada 2029: Perpres 12/2025 tentang RPJMN 2025–2029, sebagaimana disampaikan KLH/BPLH (https://kemenlh.go.id/news/detail/indonesia-bersih-2029-klhbplh-pacu-pengelolaan-sampah-100).

### Yang tetap tidak tersedia
- Seri per kab/kota 2020–2022 dan seluruh angka 2024–2025 (portal SIPSN baru hanya menampilkan data update 2026; laman lama 404). Dashboard dan video tidak mengisi tahun-tahun ini.

**Keluaran:** `03_output/tren_capaian_provinsi.csv` (dibangkitkan `scripts/build_data.py`, dengan uji aritmetika di atas sebagai assert).
