# Takar: rancangan arsitektur dan skema database

23 Desember 2026. Status: **menunggu persetujuan**. Acuan: PRD versi (4).

## 1. Tujuan dan batasan

Satu instruksi menghasilkan rekap dan draf tagihan untuk 15 toko, lalu pemilik menyetujui. Selesai sebelum 6 Januari 2027, stabil saat demo, dan setiap bagian bisa dijelaskan tim sendiri.

Di luar cakupan: semua non-goals PRD. Anti-goal: angka yang berasal dari LLM, atau tagihan keluar tanpa persetujuan.

## 2. Pendekatan yang dipertimbangkan

Stack sudah diputuskan PRD. Yang tersisa:

| Keputusan | Pilihan | Untung rugi |
|---|---|---|
| Eksekusi agen | **Satu job menjalankan seluruh loop** | Sederhana; gagal berarti ulang dari awal (aman karena draf bisa ditimpa) |
| | Satu job per langkah | Bisa dilanjutkan, tapi harus menyimpan riwayat pesan dan lebih rumit |
| Simpan foto | **Railway Bucket (S3)** | Bisa dibaca web dan worker; perlu paket S3 |
| | Volume | Hanya bisa dipasang ke satu service |
| | Kolom BLOB di MySQL | Tanpa layanan tambahan, database cepat membengkak |

Yang tebal adalah rekomendasi.

## 3. Arsitektur

```mermaid
flowchart LR
  B[Browser: React + Inertia] <--> W[Web Laravel]
  W -->|dispatch job| Q[Queue worker]
  W <--> DB[(MySQL)]
  Q <--> DB
  W <--> S[(Bucket foto)]
  Q <--> L[LLM: DeepSeek / Gemini]
  W <-->|baca foto F2| L
```

### Lapisan kode

| Komponen | Tugas |
|---|---|
| `Http/Controllers` | Validasi request, render Inertia. Tanpa rumus |
| `Jobs/RunAgentTask` | Menjalankan `AgentRunner` |
| `Agent/AgentRunner` | Loop, batas langkah, mencatat `agent_steps` |
| `Agent/Tools/*` | 7 tool, pembungkus tipis di atas service |
| `Services/RekapService` | **Satu-satunya** tempat hitung terjual, tagihan, dan status toko |
| `Services/RecommendationService` | Aturan F3 |
| `Services/InvoiceService` | Buat draf, edit, setujui, tolak, terkirim, lunas; link wa.me |
| `Services/NotaReader` | Baca foto (di request web, bukan di agent loop) |
| `Services/LlmClient` | HTTP ke LLM format OpenAI-compatible |

### LlmClient

- DeepSeek dan Gemini sama-sama menyediakan endpoint OpenAI-compatible. Base URL, key, dan model dibaca dari `.env`.
- Pesan assistant dimasukkan ke riwayat **utuh**. DeepSeek menolak (400) jika `reasoning_content` hilang pada mode thinking, dan Gemini mewajibkan thought signature.
- `thinking` dimatikan untuk DeepSeek (parameter hanya dikirim ke DeepSeek) agar demo cepat.
- Provider tidak diganti di tengah tugas.

### Agent loop

1. Web menolak instruksi baru jika masih ada tugas `planning` atau `running`, lalu membuat `agent_tasks` dan dispatch job.
2. System prompt memuat tanggal hari ini dan daftar periode yang tersedia.
3. LLM memilih tool. **Tool hanya menerima `periode`**, tidak pernah angka. Tool membaca DB sendiri.
4. LLM menerima ringkasan; detail lengkap disimpan di `agent_steps`.
5. `ajukan_persetujuan` menghentikan loop: status `waiting_approval`.
6. Setelah itu LLM tidak dipanggil lagi. PHP yang menangani persetujuan dan link wa.me.

Satu langkah = satu panggilan LLM, maksimal 8. Job: `tries = 1`, `timeout = 300`, `retry_after = 330`, tanpa retry HTTP otomatis (8 x 30 = 240 detik). `failed()` mengubah tugas menjadi `failed` agar tidak menggantung.

`buat_draf_invoice` menghitung dan memvalidasi sendiri lewat `RekapService`, sehingga toko bermasalah tetap tertahan walaupun LLM melewati `cek_selisih`.

Status tugas: `planning → running → waiting_approval → executing → done`, atau `failed`. Tugas rekomendasi langsung `running → done`. Tugas menjadi `done` saat tidak ada lagi invoice draft miliknya. Menjalankan ulang memindahkan draf ke tugas baru dan menutup tugas lama.

## 4. Skema database

Konvensi: `periode` = `CHAR(7)` format `YYYY-MM` di semua tabel; uang = `BIGINT UNSIGNED` rupiah; qty = `INT UNSIGNED`; semua tabel punya `id` dan timestamps.

```mermaid
erDiagram
  stores ||--o{ shipments : menerima
  shipments ||--|{ shipment_items : berisi
  stores ||--o{ stock_reports : dilaporkan
  stock_reports ||--|{ stock_report_items : berisi
  stores ||--o{ invoices : ditagih
  invoices ||--|{ invoice_items : berisi
  products ||--o{ shipment_items : ""
  products ||--o{ stock_report_items : ""
  products ||--o{ invoice_items : ""
  users ||--o{ agent_tasks : memberi
  agent_tasks ||--o{ agent_steps : mencatat
  agent_tasks |o--o{ invoices : membuat
  users ||--o{ audit_logs : melakukan
```

| Tabel | Kolom | Constraint dan index |
|---|---|---|
| `users` | bawaan Breeze | |
| `products` | nama, harga_modal (null), harga_setor, harga_jual_saran (null), masa_simpan_hari | soft delete |
| `stores` | nama, nama_pemilik (null), tipe (warung, kantin, koperasi, kedai, toko, minimarket, lainnya), alamat, no_whatsapp (format 62...), lat (null), lng (null) | soft delete |
| `store_opening_stocks` | store_id, product_id, periode, qty | titipan awal toko baru; unique (store_id, product_id); dikunci setelah laporan pertama |
| `shipments` | store_id, tanggal, periode (diturunkan dari tanggal), status `draft/dikirim` | index (store_id, periode) |
| `shipment_items` | shipment_id, product_id, qty_kirim | unique (shipment_id, product_id) |
| `stock_reports` | store_id, periode, sumber `form/foto`, foto_path (null), status `draft/confirmed` | unique (store_id, periode) |
| `stock_report_items` | stock_report_id, product_id, qty_sisa, qty_retur | unique (stock_report_id, product_id) |
| `invoices` | store_id, periode, agent_task_id (null), total, status `draft/approved/rejected/sent/paid`, decided_by (null), decided_at, rejected_reason, sent_at, paid_at | unique (store_id, periode); index (periode, status) |
| `invoice_items` | invoice_id, product_id, stok_awal, qty_kirim, qty_sisa, qty_retur, qty_terjual, harga_setor, harga_modal (null), subtotal | unique (invoice_id, product_id); harga_modal tidak pernah dikirim ke toko |
| `agent_tasks` | user_id, instruksi, periode (null), status, langkah_terakhir, hasil (text), error | index (status) |
| `agent_steps` | agent_task_id, urutan, tool, input_json, output_json, status `ok/error`, error, durasi_ms | unique (agent_task_id, urutan) |
| `audit_logs` | user_id, agent_task_id (null), aksi, subjek_type, subjek_id, sebelum_json, sesudah_json | hanya ditambah; index (subjek_type, subjek_id) |

Foreign key: item ikut terhapus bersama induknya (cascade). Produk dan toko tidak bisa dihapus permanen karena dipakai riwayat.

`audit_logs` diperlukan karena invoice `rejected` ditimpa saat instruksi diulang, sehingga tanpa tabel ini alasan dan pelaku penolakan hilang. Edit laporan juga perlu tercatat.

Status invoice: `draft → approved → sent → paid`; `approved → paid` juga boleh; `draft → rejected → draft` (saat diulang).

## 5. Aturan data

- Hanya laporan `confirmed` dan shipment `dikirim` yang dihitung.
- `stok_awal` = sisa pada laporan periode sebelumnya, 0 jika belum pernah ada kiriman. Di periode titipan awal toko (`store_opening_stocks`), stok awal = titipan awal; periode sesudahnya tanpa laporan = data kurang.
- Untung kotor = Σ terjual × (harga_setor − harga_modal), hanya baris dengan harga_modal terisi. Umur piutang dihitung dari jatuh tempo (dikirim + tempo hari) untuk invoice `sent`.
- `terjual = stok_awal + kirim - sisa - retur`; `total = Σ terjual x harga_setor`.
- Status toko per periode:
  - **belum lapor**: tidak ada laporan confirmed.
  - **data kurang**: ada kiriman lama tetapi laporan periode sebelumnya tidak ada. Jangan anggap stok awal 0.
  - **janggal**: ada produk dengan terjual negatif. Satu produk menahan seluruh toko.
  - **siap**: selain itu. Hanya status ini yang dibuatkan invoice.
- Laporan baru bisa dikonfirmasi jika **semua produk yang punya stok sudah terisi**. Baris yang hilang bukan berarti sisa 0.
- Edit yang menghasilkan terjual negatif ditolak.
- Laporan dikunci setelah invoice periode itu `approved`.

Contoh untuk unit test:

| Produk | Awal + kirim − sisa − retur | Terjual | Harga setor | Subtotal |
|---|---|---|---|---|
| A | 5 + 30 − 8 − 2 | 25 | 8.000 | 200.000 |
| B | 0 + 20 − 4 − 0 | 16 | 12.000 | 192.000 |
| Total | | | | **392.000** |

## 6. Aturan F3

Per toko dan produk, `tersedia = stok_awal + kirim`, `k` = total kirim periode terakhir. Perbandingan memakai bilangan bulat.

1. Data periode terakhir tidak siap, atau `tersedia = 0`: "data belum lengkap".
2. `terjual/tersedia < 30%` pada 3 periode berturut-turut: berhenti titip.
3. `> 85%`: `ceil(k x 1,2)`.
4. `< 40%`: `floor(k x 0,8)`.
5. Selain itu: `k`.
6. Hasil 0, sisa 0, dan tidak berhenti titip: 1.

Alasan per baris dibuat PHP dari template. LLM hanya menulis ringkasan keseluruhan, supaya muat di slot demo.

## 7. Demo, error, dan tes

- `php artisan demo:reset` (dan tombol untuk akun demo) mengembalikan data awal. Tanpa ini, juri kedua melihat semua invoice sudah disetujui.
- Error LLM, timeout, JSON tidak valid, atau argumen salah: tugas `failed` dengan pesan jelas dan tombol coba lagi.
- Unit test: `RekapService`, `RecommendationService`. Feature test: approval, penolakan server atas aksi pada status yang salah, `AgentRunner` dengan `LlmClient` palsu.

## 8. Diserahkan ke pembuat

Desain UI, nama route, bentuk ringkasan tool, teks prompt, dan template pesan WhatsApp.

Rumus tagihan hanya ada di `RekapService`, sehingga mudah diganti jika survei P9/P10 menunjukkan model persentase (perlu juga kolom persen di `stores` dan `invoice_items`).


## Amandemen 26 Desember 2026: dari prototipe ke produk

Keputusan pemilik proyek: Takar dibangun untuk dipakai usaha sungguhan, bukan simulasi. Yang berubah dari dokumen di atas:

1. **Kepemilikan per akun.** Setiap tabel induk (`products`, `stores`, `shipments`, `stock_reports` lewat toko, `invoices`, `agent_tasks`, `audit_logs`) punya `user_id`. Semua query dan validasi `exists` dibatasi pemilik; akun lain mendapat 404, termasuk rute berkas foto.
2. **Kolom tambahan dari prototipe:** `products.nama_pendek`, `products.ikon`, `stores.area`, `stores.bergabung`, `shipments.kode` (unik per user), `invoices.kode` (unik per user), `invoices.pcs`, `agent_tasks.nomor` (urut per user), `agent_tasks.jenis`, `agent_steps.judul`, `agent_steps.ringkas`, `audit_logs.kalimat`, `audit_logs.rincian`, `audit_logs.pelaku`, urutan item, dan tabel `pengaturan_usaha` (nama, sapaan, usaha, WA, tempo hari, templat pesan).
3. **Rumus tetap di `Siklus`/`Ringkasan`/`Performa`.** Kelas `Gudang` menyusun array data (bentuk yang dipakai rumus sekarang) dari Eloquent untuk dibaca; setiap penulisan adalah transaksi baris, bukan menyimpan seluruh array.
4. **Jam asli** (`now('Asia/Jakarta')`) untuk semua akun. Jam beku `JAM_AWAL` dihapus.
5. **Periode aktif.** Laporan sisa, Persetujuan, Beranda, Toko, Produk, dan usulan kiriman memakai `periodeAktif()`: bulan lalu bila bulan lalu punya kiriman `dikirim` yang belum semua dilaporkan atau tagihannya belum semua diputuskan; selain itu bulan berjalan. Halaman itu juga punya pemilih bulan (`?periode=YYYY-MM`, hanya bulan yang punya kiriman).
6. **Akun demo** ditandai kolom `users.is_demo`. Tombol "Coba demo" membuat akun demo baru berisi data contoh yang digeser ke bulan lalu terhadap tanggal daftar (tanpa tanggal di masa depan). Akun demo dihapus beserta fotonya setelah 7 hari. Di akun demo, tautan WhatsApp dibuka tanpa nomor tujuan; di akun biasa memakai nomor toko.
7. **Pengguna baru mulai kosong**, lewat daftar akun lalu orientasi (usaha, sapaan, produk pertama, toko pertama).
8. **Pengiriman WhatsApp tetap ketukan manual pemilik** lewat `wa.me` (tanpa WhatsApp Business API). Teks layar tidak boleh menyebut agen mengirim sendiri. Tagihan ditandai terkirim setelah pemilik mengonfirmasi. Pesan memuat tautan nota bertanda tangan yang bisa dibuka toko tanpa login. Diputuskan 26 Desember 2026: tidak memakai pustaka tidak resmi (mis. Baileys) karena risiko nomor usaha diblokir. Kirim otomatis, bila dibutuhkan nanti, lewat WhatsApp Business Platform resmi (Cloud API) sebagai rencana terpisah.
9. **Tidak ada jalur tiruan.** `PembacaNota`, durasi langkah simulasi, dan perencana kata kunci dihapus; kegagalan AI tampil jelas dengan coba lagi atau isi manual.
10. **Hosting:** Railway (web, worker, cron, MySQL) + bucket privat Cloudflare R2 untuk foto + pengirim email untuk reset kata sandi + cadangan database terjadwal dengan satu uji pemulihan. Domain boleh lewat Cloudflare. Cloudflare Workers/Pages tidak menjalankan Laravel.
