# Diangkut, Bukan Dikelola — Laporan Analisis Tahap 2

*Peta Prioritas Krisis Sampah 15 Kabupaten/Kota Lampung Menuju 100% Terkelola 2029*

Dokumen kerja internal tim untuk AI & Coding Dashboard Challenge, Festival & Expo Sains Data Nasional 2026. Disusun Minggu, 13 Desember 2026. Ini **bukan** file RINGKASAN yang dikumpulkan; isinya menjadi bahan dashboard, ringkasan 3 halaman, dan presentasi final.

## Pesan utama

Tiga perempat sampah Lampung tidak terkelola, separuhnya berasal dari tiga daerah, dan kenaikan capaian provinsi 2023–2026 hanya bertumpu pada satu angka Lampung Selatan. Satu-satunya faktor yang konsisten berkaitan dengan capaian adalah TPA open dumping, bukan kemiskinan, kekayaan, atau kepadatan penduduk.

## 1. Data dan metode

- **Unit analisis:** 15 kabupaten/kota Provinsi Lampung.
- **Sumber:**
  - SIPSN KLH (dashboard update 2026): timbulan, % terkelola, jenis TPA, status RIPS, bank sampah, MRF, PSEL/RDF, serta 520 baris nasional untuk peringkat.
  - Kepgub Lampung G/146/V.10/HK/2025: Tabel 2.1 (KLH, data 2023), Tabel 2.2 (DLH Provinsi, data 2023), Tabel 2.3 (kondisi TPA 2024), Lampiran L.3 (rencana fasilitas).
  - BPS Provinsi Lampung: penduduk dan kepadatan 2025, % penduduk miskin 2025, PDRB per kapita ADHB 2025 (angka sangat sementara).
  - Rincian URL dan tanggal akses ada di `SUMBER_DATA.md`.
- **Indikator:**
  - % terkelola provinsi = rata-rata tertimbang timbulan.
  - Sampah tak terkelola = timbulan × (100 − % terkelola)/100.
  - Laju yang dibutuhkan = (100 − capaian 2026)/3 tahun.
- **Tipologi:** hierarchical clustering Ward (k = 4) atas empat variabel terstandardisasi: % terkelola 2026, log kepadatan, status TPA open dumping, dan bank sampah aktif per 100 ribu penduduk. Hasilnya diuji dengan K-Means, silhouette, leave-one-out, dan set variabel alternatif.
- **Asosiasi:** korelasi Spearman dengan interval kepercayaan bootstrap 95% (2.000 ulangan), dihitung dengan dan tanpa Lampung Selatan.
- **Reproduksi dan verifikasi:**
  - Semua angka dihasilkan notebook `analisis_sampah_lampung.ipynb` dari file mentah di `01_raw/`. Notebook dijalankan ulang dari awal tanpa error.
  - Angka kunci dihitung ulang secara terpisah langsung dari file mentah, dan hasilnya cocok.

## 2. Lima insight terkunci

### Insight 1 — 77,5% sampah Lampung tidak terkelola, dan tidak satu pun daerah punya rencana induk yang sah

- Dari 4.667 ton/hari timbulan, **3.616,5 ton/hari (77,5%) tidak terkelola** (SIPSN 2026).
- Capaian provinsi 22,5%, di bawah rata-rata nasional 24,7%.
- **Tidak ada dari 15 daerah yang punya RIPS (Rencana Induk Pengelolaan Sampah) yang disahkan:**
  - 5 daerah punya dokumen atau draf yang belum disahkan.
  - 1 daerah masih dalam perencanaan.
  - 8 daerah tidak punya RIPS.
  - 1 daerah belum ada informasi.
- **TPA open dumping:** 9 daerah berlabel open dumping di SIPSN 2026. Menurut DLH 2024, **12 dari 15 daerah** mengoperasikan sedikitnya satu TPA secara open dumping.

### Insight 2 — Tiga daerah menanggung separuh masalah

![Pareto sampah tak terkelola](figures/fig1_pareto.png)

**Gambar 1.** Sampah tak terkelola per kabupaten/kota (ton/hari), SIPSN KLH update 2026, n = 15. Tiga batang gelap adalah daerah prioritas.

- Tiga daerah menanggung **50,3%** sampah tak terkelola provinsi:

  | Daerah | Sampah tak terkelola (ton/hari) |
  |---|---|
  | Bandar Lampung | 649,3 |
  | Lampung Tengah | 625,7 |
  | Lampung Timur | 544,7 |

- Delapan daerah menanggung 80,5%.
- Artinya, kebijakan yang menyebar rata ke 15 daerah membuang daya ungkit.

### Insight 3 — Kemajuan provinsi itu semu: semuanya datang dari satu angka

![Sensitivitas kemajuan provinsi](figures/fig3_kemajuan_satu_angka.png)

**Gambar 3.** % sampah terkelola provinsi, rata-rata tertimbang timbulan.

- Data: 2023 dari versi KLH (Kepgub Tabel 2.1, n = 15); 2026 dari SIPSN (n = 15).
- Garis biru menghitung ulang tanpa Kabupaten Lampung Selatan (n = 14).
- Tahun di antaranya tidak punya data per kabupaten/kota.

**Temuan:**

- **Dengan 15 daerah:** capaian naik dari 15,5% (2023) ke 22,5% (2026).
- **Tanpa Lampung Selatan:** capaian turun tipis dari **9,0% ke 8,7%**.
- **Peringkat nasional:** turun dari ke-15 menjadi **ke-32 dari 38 provinsi**. Median provinsi 20,1%.
- **Angka Lampung Selatan belum terverifikasi:**
  - Capaiannya 90,8% di SIPSN 2026.
  - Padahal DLH 2024 mencatat TPA Tanjung Sari Natar beroperasi open dumping.
  - Status verifikasi DLH 2023 daerah ini belum "ACC KLHK".
- **Laju yang dibutuhkan:** target Kepgub 100% terkelola pada 2029 menuntut **+25,8 poin per tahun**. Itu **11 kali** laju 2023–2026 (+2,3 poin per tahun). Tanpa Lampung Selatan, laju historisnya −0,1 poin per tahun.

### Insight 4 — Masalahnya di TPA, bukan di kekayaan atau kemiskinan

Korelasi Spearman dengan % terkelola 2026:

| Variabel | ρ (n = 15) | p | IK 95% bootstrap | ρ tanpa Lampung Selatan (n = 14) | p |
|---|---|---|---|---|---|
| TPA open dumping (SIPSN) | −0,63 | 0,012 | −0,87 s.d. −0,17 | −0,57 | 0,032 |
| Bank sampah aktif per 100 ribu | 0,29 | 0,29 | −0,35 s.d. 0,78 | 0,30 | 0,29 |
| Timbulan kg/orang/hari | 0,29 | 0,29 | −0,31 s.d. 0,74 | 0,13 | 0,66 |
| PDRB per kapita 2025 | −0,19 | 0,50 | −0,68 s.d. 0,38 | −0,32 | 0,27 |
| Kepadatan penduduk | 0,17 | 0,55 | −0,46 s.d. 0,71 | 0,07 | 0,82 |
| % penduduk miskin 2025 | 0,08 | 0,78 | −0,49 s.d. 0,67 | 0,01 | 0,98 |

- **Hanya status TPA open dumping yang berasosiasi.** Arahnya konsisten dengan dan tanpa Lampung Selatan.
- **Kekuatan bukti sedang, bukan kuat.** Tanpa Lampung Selatan, interval bootstrapnya (−0,87 s.d. 0,04) menyentuh nol.
- **Variabel lain tidak menunjukkan asosiasi yang terdeteksi.** Kekayaan, kemiskinan, kepadatan, dan bank sampah semuanya punya interval lebar yang mencakup nol. Dengan n = 15, ini berarti tidak terdeteksi, bukan terbukti tidak berpengaruh.
- **Pesan kebijakan:** jangan menunggu daerah "kaya dulu"; benahi TPA-nya.

### Insight 5 — "Diangkut, bukan dikelola": data pemantauan tidak satu suara

![Dua angka resmi 2023](figures/fig2_diangkut_vs_dikelola.png)

**Gambar 2.** Dua versi resmi capaian 2023 untuk 15 daerah yang sama, dari Kepgub Lampung G/146/V.10/HK/2025.

- **Versi DLH (Tabel 2.2):** pengurangan + penanganan, dengan sampah yang diangkut ke TPA dihitung sebagai penanganan.
- **Versi KLH (Tabel 2.1):** TPA open dumping tidak dihitung sebagai penanganan.

**Temuan:**

- **Dua versi resmi berselisih lebih dari 20 poin di 7 daerah.**
  - Di 6 daerah, versi DLH jauh lebih tinggi karena sampah yang hanya *diangkut* ke TPA open dumping ikut dihitung sebagai "penanganan". Contoh paling tajam: Bandar Lampung 97,5% versi DLH, tetapi 4,7% versi KLH.
  - Lampung Selatan justru sebaliknya.
- **Label TPA di SIPSN 2026 tidak cocok dengan kondisi lapangan.**
  - Tiga daerah berlabel *controlled landfill* di SIPSN 2026 (Lampung Timur, Tanggamus, Lampung Selatan) mengoperasikan TPA secara open dumping menurut DLH 2024.
  - Di 8 daerah, jenis TPA di dokumen berbeda dari metode operasional aktual.
- **Timbulan 9 kabupaten tampaknya hasil estimasi, bukan timbangan.** Angkanya berkumpul di sekitar 0,39–0,41 kg/orang/hari, yang menunjukkan faktor estimasi seragam.
- Inilah makna judul kita: banyak sampah yang **diangkut, bukan dikelola**, dan sistem pencatatannya ikut menyamarkan hal itu.

## 3. Tipologi daerah

![Klaster daerah](figures/fig4_klaster.png)

**Gambar 4.** Kepadatan penduduk 2025 (BPS) terhadap % terkelola 2026 (SIPSN), keduanya skala log, n = 15.

- Warna dan bentuk penanda menunjukkan klaster: Ward k = 4 atas empat variabel terstandardisasi, dan K-Means memberi pengelompokan identik.
- Luas titik sebanding dengan sampah tak terkelola.

| Klaster | Anggota | Median % terkelola | Porsi sampah tak terkelola provinsi | Ciri |
|---|---|---|---|---|
| K1 Kota padat, TPA open dumping | Bandar Lampung, Metro | 9,6% | 20,7% | Kepadatan tinggi, TPA Bakung dan Karang Rejo open dumping |
| K2 Kabupaten berlabel controlled landfill | Lampung Timur, Tanggamus, Way Kanan, Tulang Bawang, Lampung Barat | 12,0% | 35,9% | Label CL, tetapi 2 dari 5 masih open dumping di lapangan |
| K3 Kabupaten open dumping | Lampung Tengah, Lampung Utara, Pesawaran, Pringsewu, Tulang Bawang Barat, Mesuji, Pesisir Barat | 7,1% | 41,4% | Capaian terendah, porsi terbesar, 3 daerah sudah punya draf RIPS |
| K4 Anomali data | Lampung Selatan | 90,8% | 2,0% | Angka belum terverifikasi; dipisahkan agar tidak menjadi tolok ukur |

**Uji ketahanan:**

- Pada set variabel terpilih, silhouette 0,394 (tertinggi untuk k = 2–5).
- Ward dan K-Means identik (ARI 1,0).
- Leave-one-out menghasilkan ARI rata-rata 0,94, dengan nilai terendah 0,16.

**Catatan jujur:** tipologi ini **peka terhadap pilihan variabel**.

- Menambah dokumen RIPS menghasilkan ARI 0,19 terhadap tipologi terpilih.
- Mengganti bank sampah dengan PDRB dan % miskin menghasilkan ARI 0,23.

Karena itu klaster dipakai sebagai **alat baca untuk merancang intervensi**, bukan klaim statistik. Dua hal yang kokoh di semua varian adalah pemisahan open dumping vs bukan, dan Lampung Selatan sebagai pencilan.

## 4. Rekomendasi

### R1 — "Tiga daerah dulu": fokuskan dukungan provinsi ke Bandar Lampung, Lampung Tengah, dan Lampung Timur

- **Dasar:**
  - Ketiganya menanggung 50,3% sampah tak terkelola.
  - Simulasi: jika ketiganya naik ke 30% / 50% / 70%, capaian provinsi menjadi 32,0% / 40,4% / 48,9%.
  - Sebagai pembanding, menaikkan **semua** 9 daerah open dumping ke rata-rata daerah controlled landfill (13,4%) hanya menghasilkan 25,5%.
- **Langkah per daerah** (dari Lampiran L.3 Kepgub dan SIPSN):

  | Daerah | Kondisi TPA | Rencana fasilitas (Lampiran L.3) | Lain-lain (SIPSN) |
  |---|---|---|---|
  | Bandar Lampung | TPA Bakung (14,2 ha), open dumping | 2 TPS3R + 2 TPST | PSEL dalam perencanaan, RDF penjajakan |
  | Lampung Tengah | TPA Bandar Jaya, open dumping | 5 TPS3R + 2 TPST | — |
  | Lampung Timur | Berlabel CL, tetapi TPA Labuhan Maringgai open dumping | 3 TPS3R + 1 TPST | PSEL dalam perencanaan |

- **Pelaku:** Pemkot dan Pemkab terkait, dengan DLH Provinsi sebagai koordinator.
- **Indikator pantau:** % terkelola tiga daerah per semester; target antara 50% pada 2027.

### R2 — Naik kelas semua TPA open dumping menjadi controlled atau sanitary landfill

- **Dasar data:** status open dumping adalah satu-satunya variabel yang berasosiasi dengan capaian. Dua belas dari 15 daerah masih mengoperasikan TPA open dumping (DLH 2024).
- **Dasar hukum:** UU 18/2008 Pasal 44 ayat (2) mewajibkan pemerintah daerah menutup TPA sistem pembuangan terbuka paling lama 5 tahun sejak UU berlaku, yaitu 2013.
- **Risiko penegakan nyata:** KLH menutup 343 TPA open dumping secara nasional pada 2025 dan pada 2026 menyelidiki 44 TPA dengan ancaman pidana bagi pemda.
- **Urutan:**
  1. K1 (TPA Bakung, Karang Rejo).
  2. K3 (7 kabupaten).
  3. Daerah K2 yang labelnya tidak sesuai lapangan.
- **Pelaku:** pemkab/pemkot, dengan DLH Provinsi dan KLH.

### R3 — "Satu definisi, satu angka": benahi data sebelum menilai kinerja

- DLH Provinsi memakai definisi KLH: sampah yang hanya diangkut ke TPA open dumping **tidak** dihitung sebagai penanganan.
- Verifikasi lapangan Lampung Selatan, serta tiga daerah berlabel controlled landfill yang beroperasi open dumping. Hasilnya dilaporkan untuk koreksi label SIPSN.
- Ukur timbulan langsung di 9 kabupaten yang memakai faktor seragam, dengan SNI 19-3964-1994 (pengambilan contoh 8 hari berturut-turut). Kampus, termasuk UIN Raden Intan Lampung, dapat menjalankannya lewat KKN tematik atau riset mahasiswa.
- Panel keandalan data di dashboard dipakai sebagai alat pantau rutin.
- **Pelaku:** DLH Provinsi, KLH, kampus.

### R4 — RIPS sah di 15 dari 15 daerah sebelum 2029

- **Dasar:** saat ini 0 dari 15 daerah punya RIPS yang sah, padahal RIPS adalah peta jalan tiap daerah untuk menuju target 2029.
- **Jalur cepat:** 5 daerah yang dokumennya sudah ada (Tanggamus, Way Kanan, Pringsewu, Tulang Bawang Barat, Mesuji) disahkan lebih dulu.
- **Daerah lain:** 10 daerah lainnya menyusun RIPS dengan dukungan teknis provinsi.
- **Pelaku:** kepala daerah dan DPRD kabupaten/kota, dengan DLH Provinsi.

### Peta rekomendasi per pemangku kepentingan

| Pemangku kepentingan | Rekomendasi utama |
|---|---|
| Pemkot Bandar Lampung | R1, R2 (TPA Bakung), R4 |
| Pemkab Lampung Tengah, Lampung Timur | R1, R2, R4 |
| Pemkab lain di K3 | R2, R4 |
| Pemkab K2 | R2 (sesuaikan operasi dengan label), R4 |
| DLH Provinsi Lampung | R3, koordinasi R1, pantau dengan dashboard |
| KLH (SIPSN) | R3: validasi label TPA dan angka Lampung Selatan |
| Kampus dan masyarakat | R3: sampling timbulan; bank sampah di daerah dengan 0 unit aktif (Lampung Barat, Mesuji, Pesisir Barat) |

## 5. Simulasi what-if (capaian provinsi, bobot timbulan 2026)

| Skenario | % terkelola provinsi |
|---|---|
| S0 Kondisi saat ini | 22,5 |
| S0b Kondisi saat ini tanpa Lampung Selatan | 8,7 |
| S1 Semua 9 daerah open dumping naik ke rata-rata daerah controlled landfill (13,4%) | 25,5 |
| S2 Tiga daerah prioritas naik ke 30% | 32,0 |
| S2 Tiga daerah prioritas naik ke 50% | 40,4 |
| S2 Tiga daerah prioritas naik ke 70% | 48,9 |
| S3 Semua daerah minimal 30% | 40,3 |
| S3 Semua daerah minimal 50% | 56,9 |

**Cara membaca:** menaikkan tiga daerah ke 50% (40,4%) hampir setara dengan menaikkan **seluruh** 15 daerah ke minimal 30% (40,3%), dengan beban kerja jauh lebih sedikit.

## 6. Spesifikasi dashboard Looker Studio (bahan kerja Senin)

### Sumber data

Unggah ke Google Sheets, lalu sambungkan ke Looker Studio:

| File | Fungsi |
|---|---|
| `dashboard_kabkota.csv` | Utama, 15 baris |
| `dashboard_pareto.csv` | Pareto |
| `dashboard_keandalan_data.csv` | Panel keandalan data |
| `dashboard_simulasi_skenario.csv` | Tabel skenario |
| `analisis_korelasi_spearman.csv` | Tabel korelasi |

Kamus kolom ada di `kamus_data.csv`.

### Halaman

1. **Ringkasan:** scorecard 77,5% tak terkelola, 0/15 RIPS sah, 12/15 TPA open dumping, peringkat 32/38 tanpa Lampung Selatan; ditambah Pareto.
2. **Peta & tipologi:** geo chart dan sebaran klaster.
3. **Diangkut, bukan dikelola:** panel keandalan data (dumbbell DLH vs KLH, tabel label TPA vs aktual).
4. **Simulasi:** slider target dan scorecard capaian provinsi.

### Kontrol filter (syarat minimal ≥1)

- Daftar pilihan klaster.
- Daftar pilihan kabupaten/kota.
- Kotak centang "sertakan anomali data" berdasarkan `flag_anomali_data`.

### Parameter

- `target_prioritas`: angka 0–100, bawaan 0.
- `target_semua`: angka 0–100, bawaan 0.

### Field terhitung

```
terkelola_simulasi =
CASE
  WHEN kab IN ("Bandar Lampung", "Lampung Tengah", "Lampung Timur")
    THEN NARY_MAX(terkelola26_pct, target_prioritas, target_semua)
  ELSE NARY_MAX(terkelola26_pct, target_semua)
END

pct_provinsi_saat_ini   = SUM(timbulan26_tpd * terkelola26_pct) / SUM(timbulan26_tpd)
pct_provinsi_simulasi   = SUM(timbulan26_tpd * terkelola_simulasi) / SUM(timbulan26_tpd)
tambahan_ton_terkelola  = SUM(timbulan26_tpd * (terkelola_simulasi - terkelola26_pct) / 100)

lokasi_peta = CONCAT(CONCAT(CASE WHEN tipe = "Kota" THEN "Kota " ELSE "Kabupaten " END, kab), ", Lampung, Indonesia")
```

**Uji wajib setelah dibuat** (harus sama dengan tabel skenario):

| Pengaturan | Hasil yang benar |
|---|---|
| Kedua parameter 0 | 22,5 |
| `target_prioritas` = 50 | 40,4 |
| `target_semua` = 50 | 56,9 |

## 7. Keterbatasan (disampaikan terbuka di dashboard dan ringkasan)

- **Ukuran sampel kecil (n = 15).** Korelasi hanya menunjukkan asosiasi, bukan sebab-akibat, dan daya ujinya rendah.
- **Tipologi peka terhadap pilihan variabel** (ARI 0,19–0,23 terhadap set alternatif).
- **Data historis terbatas.** SIPSN historis per kabupaten 2021–2025 tidak dapat diakses (sipsn.kemenlh.go.id mengembalikan 404), sehingga tren hanya dua titik: 2023 versi KLH dan 2026 SIPSN.
- **Lampung Selatan (90,8%) belum terverifikasi.** Analisis menampilkannya dengan dan tanpa daerah ini.
- **PDRB 2025** adalah angka sangat sementara BPS.
- **Timbulan di 9 kabupaten** tampaknya estimasi dengan faktor seragam.

## 8. Isi paket dan cara reproduksi

- `01_raw/`: 11 file mentah apa adanya.
- `02_clean/master_gabungan_bersih.csv`: tabel gabungan.
- `03_output/`: 7 tabel siap Looker dan analisis, ditambah `kamus_data.csv`.
- `figures/`: 4 grafik.
- `analisis_sampah_lampung.ipynb`: siap Colab; ubah `BASE` ke folder proyek.
- `SUMBER_DATA.md`: log sumber, tanggal akses, pemeriksaan.

## 9. Langkah berikutnya (Senin, 14 Desember)

1. Bangun dashboard Looker Studio sesuai bagian 6 dan jalankan uji wajibnya.
2. Tulis teks insight dan rekomendasi di dashboard. Setiap angka di dashboard harus sama dengan laporan ini.
3. Mulai draf RINGKASAN 3 halaman (A4, Times New Roman 12, spasi 1,5), termasuk pernyataan penggunaan AI.
