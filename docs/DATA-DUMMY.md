# Data contoh (dummy) dan data yang wajib diisi asli

> Diperbarui 25 Desember 2026, setelah semua layar kecuali Login (Beranda, Paket A, Laporan sisa, Agen, Persetujuan, Tagihan, Kiriman berikutnya, Riwayat, Pengaturan).
> Semua yang ada di sini **harus diganti atau dihapus sebelum aplikasi dipakai pelanggan.**
> Cari cepat di kode: `ContohData::`, `IsiAwal::`, `GudangSesi`, `PembacaNota`, `AgenTakar`, `62812000001`, dan kata `Ibu` di JSX (`grep -rnw Ibu resources/js`).
> Nama tabel dan kolom tujuan mengikuti `docs/superpowers/specs/2026-12-23-takar-arsitektur-skema-design.md` §4.

## Wajib diisi data valid (sebelum dipakai pelanggan)

Tanpa data ini tagihan salah hitung atau terkirim ke orang yang salah.

- [ ] **Usaha:** nama pemilik, sapaan (Ibu/Bapak), nama usaha. Muncul di kop surat jalan dan tagihan.
- [ ] **Produk:** nama, **harga setor**, masa simpan (hari). Harga modal sangat disarankan: tanpa itu untung kotor produk itu tidak dihitung.
- [ ] **Toko:** nama, **nomor WhatsApp** yang benar (format 62…), area.
- [ ] **Kiriman:** toko tujuan, **tanggal kirim**, **jumlah per produk**, status dikirim. Ini dasar stok awal dan tagihan.

Boleh kosong atau diisi belakangan: nama pendek produk (otomatis dari nama), ikon produk, harga modal, harga jual saran, nama pemilik toko (sapaan WA memakai nama toko), tipe toko (bawaan Warung), alamat toko, titik lokasi toko, titipan awal (hanya untuk toko yang sudah punya barang Ibu sebelum dicatat).

## Ringkasan

| Bagian | Sumber sekarang | Nanti diganti dengan |
|---|---|---|
| Semua angka dan nama | `app/Support/ContohData.php` (ditulis tangan) | Tabel database (Eloquent) per akun pemilik |
| Simpanan semua layar | `app/Support/GudangSesi.php` (sesi browser, kunci `takar.gudang.v3`), diisi sekali oleh `IsiAwal::buat()` | Tabel `products`, `stores`, `shipments`, `shipment_items`, `stock_reports`, `invoices`, `invoice_items`, `agent_tasks`, `agent_steps`, `audit_logs`, `settings` |
| Baca foto nota | `app/Support/PembacaNota.php` (**tiruan**: hasil dibuat dari stok toko, satu baris ragu dan satu tak dikenali) | Panggilan model visi (PRD F1) |
| Agen | `app/Support/AgenTakar.php` (**tiruan**: urutan tool dari kata kunci, durasi langkah disimulasikan; tool-nya asli dari `Siklus`) | Agent loop + LLM, batas 8 langkah |
| Foto nota yang diunggah | Disk `local`, folder `laporan-foto/`, nama berkas disimpan di sesi | Disk privat (S3/R2) + kolom `stock_reports.foto_path` |
| Tanggal "hari ini" | `GudangSesi::sekarang()` / `hariIni()` = **28 Des 2026 14.20 WIB + detik berjalan sejak sesi dibuka** (`JAM_AWAL`) | `now('Asia/Jakarta')` |
| Akun pemilik | `ContohData::pemilik()` = Bu Rina, "Keripik & Kue Rina" | Akun login + pengaturan usaha (login dipasang terakhir) |

`GudangSesi` hanya menyimpan perubahan selama sesi browser berjalan. Hapus cookie atau pakai browser lain, dan data kembali ke contoh awal.
Ini disengaja untuk fase frontend, jangan dipakai untuk data sungguhan.

## Per layar

### Kerangka (semua halaman)

| Data | Sumber sekarang | Status | Yang mengisi data asli |
|---|---|---|---|
| Nama pemilik, inisial, nama usaha (bilah atas, menu akun, kop surat jalan) | Pengaturan di `GudangSesi` (awalnya `IsiAwal` ← `ContohData::pemilik()`) | **Dummy**, bisa diubah di `/pengaturan` | Pemilik saat daftar / Pengaturan |
| Sapaan "Ibu" di teks antarmuka | Tertulis tetap di JSX (semua layar) | **Dummy** | Ambil dari pengaturan akun (Ibu/Bapak/nama) |
| Badge Laporan sisa, Persetujuan, Tagihan | `Ringkasan::kerangka()` dari data sesi lewat `Siklus` | Logika asli, data dummy | Query yang sama ke database |
| Notifikasi (belum lapor, janggal, telat bayar, tugas menunggu) | `Ringkasan::kerangka()`, dibentuk dari keadaan data | Logika asli, data dummy | Tabel notifikasi / event (status dibaca disimpan) |
| Daftar toko di palet perintah | `GudangSesi` (ikut perubahan di halaman Toko) | Sementara | Query `stores` aktif |

### Beranda (`/`)

| Data | Sumber sekarang | Status |
|---|---|---|
| Semua angka, grafik, kartu Perlu tindakan, Agen | `DashboardController` lewat `Ringkasan` + `Siklus` dari data sesi | Logika asli, data dummy; ikut berubah saat Ibu mengisi laporan, menyetujui, atau menandai lunas |
| Status laporan tiap toko (siap / belum lapor / janggal), terjual, sisa | `Siklus::rekap()` dari laporan di sesi | Logika asli, data dummy (`IsiAwal`) |
| Tagihan November, telat bayar | Tagihan di sesi (`IsiAwal`, awalnya dari `ContohData::tagihanNovember()`) | **Dummy** |
| "Toko Sumber Rejeki sepi 3 bulan" | `Siklus::rekomendasi()` (laku < 30% tiga bulan) | Logika asli, pola data dummy |

### Produk (`/produk`)

| Kolom | Sumber sekarang | Status | Tujuan di database | Yang mengisi |
|---|---|---|---|---|
| Diarsipkan | `GudangSesi` | Sementara | `products.deleted_at` (soft delete) | Pemilik |
| Nama, nama pendek, ikon | `ContohData::produk()` + `produkDetail()` | **Dummy** (6 produk contoh) | `products.nama`, `products.nama_pendek`*, `products.ikon`* | Pemilik |
| Harga setor | `ContohData::produk()` | **Dummy**, harga karangan | `products.harga_setor` | Pemilik, **wajib benar**: dasar tagihan |
| Harga modal | `ContohData::hargaModal()` | **Dummy**, harga karangan (bahan + kemasan) | `products.harga_modal`* (boleh kosong), disalin ke `invoice_items.harga_modal`* | Pemilik |
| Harga jual saran | `produkDetail()` (Opak sengaja kosong) | **Dummy** | `products.harga_jual_saran` (boleh kosong) | Pemilik |
| Masa simpan (hari) | `produkDetail()` | **Dummy** | `products.masa_simpan_hari` | Pemilik |
| Dititipkan ke n toko, pcs bulan ini, terjual bulan ini | Dihitung dari kiriman dan laporan di sesi | **Turunan dummy** | Dihitung dari `shipments` dan laporan sisa | Otomatis |

\* kolom belum ada di skema PRD, perlu ditambah di migrasi.

### Toko (`/toko`)

| Kolom | Sumber sekarang | Status | Tujuan di database | Yang mengisi |
|---|---|---|---|---|
| Nama toko, area | `ContohData::toko()` (15 toko di Bandung) | **Dummy** | `stores.nama`, `stores.area`* | Pemilik |
| Nama pemilik, tipe toko | `ContohData::tokoPemilik()` | **Dummy**, nama karangan | `stores.nama_pemilik`* (boleh kosong), `stores.tipe`* | Pemilik |
| Titipan awal | Kosong di semua toko contoh | Sementara | `store_opening_stocks`* (store_id, product_id, periode, qty) | Pemilik, saat menambah toko |
| Alamat | `ContohData::tokoDetail()` | **Dummy**, alamat karangan | `stores.alamat` | Pemilik |
| Nomor WhatsApp | `62812000001NN` (NN = 00–14) | **Dummy, nomor sintetis.** Tombol "Buka chat" sudah membuka wa.me sungguhan, jadi **jangan dipakai mengirim** sebelum diganti | `stores.no_whatsapp` (format 62…) | Pemilik, **wajib benar**: tagihan dikirim ke nomor ini |
| Titik lokasi (lat, lng) | `tokoDetail()`; Kantin SDN Cibeunying, Warung Mak Encum, Warung Bang Odi sengaja kosong | **Dummy**, koordinat perkiraan | `stores.lat`, `stores.lng` | Pemilik (tempel tautan Google Maps) |
| Tanggal bergabung | `tokoDetail()` | **Dummy** | `stores.created_at` | Otomatis saat toko ditambah |
| Berhenti titip | `GudangSesi` | Sementara | `stores.deleted_at` (soft delete) | Pemilik |
| Status laporan (dipakai untuk penanda toko) | `Siklus::rekap()` lewat `TokoController` | Logika asli, data dummy | Dihitung dari `stock_reports` (§5 skema) | Otomatis |
| Kiriman terakhir, "dikirimi Desember" | Turunan dari kiriman contoh | **Turunan dummy** | Query `shipments` | Otomatis |

\* `stores.area` belum ada di skema PRD.

### Kiriman (`/kiriman`, `/kiriman/baru`)

| Data | Sumber sekarang | Status | Tujuan di database |
|---|---|---|---|
| 45 kiriman Okt–Des 2026 (status dikirim) | `ContohData::kiriman()`, dibangkitkan dari pola jumlah terjual | **Dummy** | `shipments` (tanggal, periode, status) + `shipment_items.qty_kirim` |
| 2 draf 4 Jan 2027 (Kantin Kampus Itenas, Kantin SDN Cibeunying) | `ContohData::kiriman()` | **Dummy** | `shipments.status = draft` (di frontend ditulis `draf`, petakan saat simpan) |
| Nomor surat jalan `KRM-yymm-NNN` | Dibuat dari urutan id dalam bulan (`KirimanController`) | Aturan sementara | `shipments.kode`*, dibuat sekali saat simpan dan **tidak berubah** |
| Nilai setor | Jumlah × harga setor **saat ini** | Perkiraan, sesuai skema | Tidak disimpan. Skema mengunci harga di `invoice_items.harga_setor` saat tagihan dibuat, jadi nilai di daftar kiriman tetap perkiraan |
| "Terakhir n" dan "Samakan dengan …" | Kiriman terakhir ke toko yang sama | Logika asli, data dummy | Query `shipments` |

\* `shipments.kode` belum ada di skema PRD.

Angka kontrol (berguna saat memindah ke database): kiriman Desember ke 12 toko berstatus siap = **653 pcs**; Kedai Mang Ujang Desember = **55 pcs**.

### Laporan sisa (`/laporan`, `/laporan/{toko}`)

| Data | Sumber sekarang | Status | Tujuan di database |
|---|---|---|---|
| Laporan sisa Okt–Des (13 toko Desember) | `IsiAwal::buat()` | **Dummy** | `stock_reports` + item sisa/retur |
| Bu Sari (toko 3) dan Bang Odi (toko 14) belum lapor Desember | `IsiAwal::buat()` | **Dummy**, sengaja | Tidak ada baris `stock_reports` |
| Kedai Mang Ujang janggal (sisa + retur 62, stok awal + kirim 55) | `IsiAwal::buat()` | **Dummy**, sengaja | Dihitung dari data asli |
| Hasil baca foto (teks tulisan tangan, angka ragu) | `PembacaNota::baca()` | **Tiruan** | Respons model visi |

### Agen (`/agen`, `/agen/{id}`)

| Data | Sumber sekarang | Status | Tujuan di database |
|---|---|---|---|
| Riwayat tugas #19–#24 (#21 gagal) | `IsiAwal::buat()` | **Dummy** | `agent_tasks` + `agent_steps` |
| Langkah, durasi, keluaran tool | `AgenTakar::rencana()` + `Siklus` | Tool asli, perencana **tiruan** | Keluaran tool sungguhan per langkah |
| Pilihan kalimat (pekerjaan × bulan) | `AgenController::index`: bulan yang punya kiriman terkirim (paling banyak 4), kalimat dari `AgenTakar::KALIMAT` | Logika asli | Tetap |
| Jalur langkah tiap pilihan | `AgenTakar::rencana()` dijalankan tanpa menulis apa pun (November sudah diputuskan, jadi 5 langkah) | Perencana **tiruan** | Perkiraan dari LLM atau dihapus; jalur memakai urutan tool sungguhan |
| Pilihan awal: usulan kiriman Januari 2027 | Pekerjaan terbaru yang belum pernah dikerjakan (Desember sudah ditagih di #24) | Logika asli | Tetap |

### Persetujuan dan Tagihan (`/persetujuan`, `/tagihan`)

| Data | Sumber sekarang | Status | Tujuan di database |
|---|---|---|---|
| Tagihan Oktober (15, Rp 5.775.000, lunas semua) | `IsiAwal::buat()` | **Dummy** | `invoices` + `invoice_items` |
| Tagihan November (Rp 6.030.000, 11 lunas Rp 3.890.000, 2 telat) | `IsiAwal::buat()` | **Dummy** | idem |
| 12 draf Desember = Rp 5.038.000 | Dibuat agen tugas #24 | **Dummy** | idem, `status = draft` |
| Tautan WhatsApp | `Ringkasan::wa()` dari nomor toko + pesan Pengaturan | Logika asli | Tetap (wa.me, PRD F4) |
| Tanggal "dikirim" dan "lunas" | Waktu aplikasi yang dibekukan + detik berjalan | Aturan sementara | `now()` |

### Kiriman berikutnya (`/kiriman/berikutnya`)

| Data | Sumber sekarang | Status | Tujuan di database |
|---|---|---|---|
| Usulan per toko dan produk | `Siklus::rekomendasi()` dari laporan Desember | Aturan PRD asli, data dummy | Tetap, dari `invoice_items` |
| "Berhenti titip" Toko Sumber Rejeki (laku < 30% tiga bulan) | Pola data `IsiAwal` | **Dummy**, sengaja | Dihitung dari data asli |
| Draf hasil "Jadikan draf kiriman" | `GudangSesi::jadikanDraf()`, tanggal 1 bulan tujuan | Aturan sementara | `shipments.status = draft`; tanggal kirim sebaiknya dipilih pemilik |

### Riwayat (`/riwayat`)

| Data | Sumber sekarang | Status | Tujuan di database |
|---|---|---|---|
| 188 catatan awal | `IsiAwal::buat()` | **Dummy** | `audit_logs` |
| Catatan baru dari setiap aksi | `GudangSesi::catat()` | Logika asli | `audit_logs` (pelaku, aksi, subjek, sebelum/sesudah) |

### Pengaturan (`/pengaturan`)

| Data | Sumber sekarang | Status | Tujuan di database |
|---|---|---|---|
| Nama, usaha, WA pemilik `6281200000999` | `IsiAwal::buat()` | **Dummy** | `users` / `settings` |
| Jatuh tempo 7 hari, templat pesan tagihan | `IsiAwal::buat()` | Bawaan PRD | `settings` |

Angka kontrol siklus (dipakai `tests/Feature/SiklusTagihanTest.php`): 12 draf Desember = **Rp 5.038.000**; November ditagih **Rp 6.030.000**, dibayar **Rp 3.890.000**, 2 telat; 2 toko belum lapor, 1 janggal; 1 toko disarankan berhenti titip.

## Yang perlu diputuskan sebelum data asli masuk

1. **Kiriman yang sudah dikirim tidak bisa diubah atau dihapus** (sekarang ditolak dengan pesan). PRD belum mengatur koreksi salah ketik. Pilihan: kiriman koreksi, atau izin ubah selama belum ada laporan sisa.
2. **Harga setor berubah di tengah bulan**: skema mengunci harga saat tagihan dibuat (`invoice_items.harga_setor`). Nilai setor di halaman Kiriman memakai harga terbaru. Cukup, kecuali Ibu ingin nilai kiriman lama tidak ikut berubah.
3. **Tanggal draf dari usulan**: sekarang tanggal 1 bulan tujuan. Lebih tepat pemilik memilih tanggal antar saat membuat draf.
4. **Mulai pakai**: data contoh dihapus total, atau pemilik diberi tombol "Mulai dari kosong". Rekomendasi: akun baru selalu kosong, keadaan kosong di tiap layar sudah disiapkan.

## Kolom tambahan yang belum ada di skema

| Tabel | Kolom | Dipakai untuk |
|---|---|---|
| `stores` | `area` (string) | Kolom Area, chip saring, pengelompokan rute |
| `products` | `nama_pendek` (string 14, null) | Grafik Beranda, surat jalan |
| `products` | `ikon` (string, salah satu dari `GudangSesi::IKON_PRODUK`) | Ubin ikon produk di semua layar |
| `shipments` | `kode` (string unik) | Nomor surat jalan KRM-yymm-NNN |

## Cara membuang data contoh nanti

1. Buat migrasi + model untuk `products`, `stores`, `shipments`, `shipment_items` (plus kolom tambahan di atas).
2. Ganti isi `GudangSesi` dengan query Eloquent. Nama metodenya (`produk()`, `simpanProduk()`, `kiriman()`, …) tetap, jadi halaman React tidak perlu diubah. Bentuk props tetap sama.
3. Ganti `GudangSesi::sekarang()`/`hariIni()` (jam dibekukan) dengan `now('Asia/Jakarta')`. Controller lain sudah membaca lewat `GudangSesi`, `Siklus`, dan `Ringkasan`; `ContohData` tinggal dipakai `IsiAwal` sebagai isian awal.
4. Hapus `ContohData` bersama `IsiAwal` (`grep -rn "ContohData::" app` harus kosong).
5. Ganti `PembacaNota` dengan model visi dan `AgenTakar::rencana()` dengan agent loop; bentuk keluaran (baris baca, langkah tugas) dipertahankan supaya layar tidak berubah.
6. Hapus `IsiAwal` dan kunci sesi `takar.gudang.v3`.
7. Perbarui `tests/Feature/DataMasterTest.php` dan `SiklusTagihanTest.php`: angka kontrol diganti factory.
