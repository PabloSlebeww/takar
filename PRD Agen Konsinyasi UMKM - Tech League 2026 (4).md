# PRD Takar: Agen Konsinyasi UMKM

Dec 21, 2026

## Ringkasan produk

Web app dengan agen AI yang merekap titipan, menghitung barang terjual, dan menyiapkan tagihan untuk produsen UMKM yang menitipkan produk di banyak toko. Pemilik usaha memberi instruksi satu kalimat, agen menjalankan langkah-langkahnya lewat tool calling, lalu berhenti di gerbang persetujuan sebelum tagihan dikirim.

| Butir | Isi |
| --- | --- |
| Nama produk | Takar (dari kata menakar: mengukur dengan pas) |
| Nama tim | SeporsiKemenanganSebelumLulus (3 orang: 2 teknis, 1 ide dan dokumen) |
| Lomba | Tech League 2026, cabang Software Development (GDGoC IPB University) |
| Tema | Agentic Era: Human-AI Collaboration in the Digital Economy |
| Bentuk produk | Aplikasi web |
| Deadline karya | 6 Januari 2027, 23.59 WIB (karya dibekukan setelahnya) |
| Status dokumen | Draf 3, menunggu hasil survei dan nama anggota tim |

## Masalah dan bukti lapangan

Produsen yang menitipkan produk di banyak toko masih mencatat titipan, sisa barang, dan tagihan secara manual, sehingga rekap memakan waktu, selisih stok tidak terlacak, dan penagihan sering terlambat.

**Masalah yang diasumsikan (wajib divalidasi lewat survei):**

- Pencatatan titipan per toko memakai buku atau chat WA, tanpa rekap otomatis.
- Selisih antara catatan penitip dan laporan toko sering terjadi, tapi nilainya tidak pernah dihitung.
- Barang expired atau rusak di toko tidak jelas siapa yang menanggung.
- Rekap dan penagihan ke semua toko memakan waktu berjam-jam per siklus.

**Bukti lapangan (diisi dari hasil survei Google Form):**

| Indikator | Pertanyaan form | Hasil |
| --- | --- | --- |
| Jumlah responden yang sedang atau pernah menitipkan | P1 |  |
| Jumlah toko titipan per responden | P3 |  |
| Cara mencatat titipan | P5 |  |
| Cara mengetahui sisa barang di toko | P6 |  |
| Waktu rekap dan tagih per siklus | P8 |  |
| Model tagihan: harga setor atau persentase | P9 |  |
| Barang sisa: tetap di toko atau ditarik | P10 |  |
| Frekuensi selisih (skala 1 sampai 5) | P11 |  |
| Nilai kerugian per bulan | P12 |  |
| Masalah yang paling sering dialami | P13 |  |
| Minat terhadap solusi (skala 1 sampai 5) | P16 |  |
| Fitur yang paling dibutuhkan | P17 |  |
| Kutipan cerita responden (anonim, hanya yang mengizinkan di P19) | P14, P15 |  |

Metode: survei Google Form berisi 19 pertanyaan, tanpa wawancara, disebar 23 sampai 25 Desember 2026 lewat grup UMKM, kantin, dan koperasi sekitar sekolah. Target minimal 15 responden yang lolos pertanyaan penyaring, ditambah 1 data sekunder tentang UMKM. Jika responden kurang dari 15, hasil ditulis sebagai jumlah (contoh: 8 dari 12 responden), bukan persentase.

## Target pengguna dan persona

Pelanggan utama adalah produsen makanan atau minuman rumahan yang menitipkan produk di 10 sampai 30 titik, dikelola 1 sampai 2 orang, dan masih mencatat secara manual.

| Peran | Siapa | Akses di MVP |
| --- | --- | --- |
| Pengguna utama | Pemilik usaha (penitip) | Login penuh, memberi instruksi ke agen, menyetujui tagihan |
| Toko mitra | Warung, kantin sekolah, koperasi, kedai | Tidak login dan tidak memakai aplikasi. Menerima tagihan lewat pesan WhatsApp dari penitip |

**Persona contoh (data sintetis):** Bu Rina, produsen keripik singkong dan kue kering, menitipkan produk di 15 toko sekitar Bandung. Setiap akhir bulan ia keliling menghitung sisa barang, mencatat di buku, lalu menagih lewat WA satu per satu.

**Batasan target:**

- Bukan produsen besar, karena mereka sudah punya sistem distribusi sendiri.
- Minimal sekitar 10 titik titip, karena di bawah itu rekap manual masih mudah.
- Fokus makanan dan minuman, karena ada masa kedaluwarsa yang menambah alur tarik barang.

## Tujuan dan metrik keberhasilan

Produk berhasil jika satu siklus rekap dan penagihan untuk 15 toko bisa selesai dalam kurang dari 10 menit, dengan setiap tagihan disetujui manusia sebelum dikirim.

| Metrik | Target MVP | Cara mengukur |
| --- | --- | --- |
| Waktu satu siklus rekap dan tagih (15 toko) | Kurang dari 10 menit | Diukur di video demo, dibandingkan waktu manual dari survei (P8) |
| Akurasi perhitungan terjual dan tagihan | 100% | Unit test pada tools deterministik |
| Akurasi baca foto nota | Minimal 90% per baris setelah konfirmasi | Uji 10 foto nota contoh |
| Aksi kritis tanpa persetujuan | 0 | Audit log |
| Agen selesai tanpa error pada skenario demo | 10 dari 10 percobaan | Uji berulang sebelum rekam video |

Angka pembanding kondisi manual (jam per siklus, nilai selisih per bulan) diambil dari hasil survei (P8 dan P12).

## Scope MVP dan non-goals

MVP berisi 3 fitur unggulan ditambah fondasi data. Fitur di luar daftar ini masuk roadmap dan tidak dikerjakan selama lomba.

**Masuk MVP (wajib selesai sebelum 6 Januari 2027):**

- Data master: produk, toko mitra, pengiriman titipan.
- F1. Satu kalimat, satu siklus tagihan (agen + timeline + approval gate).
- F2. Foto nota atau rak menjadi data, dengan konfirmasi pengguna.
- F3. Rekomendasi alokasi titipan berikutnya per toko.
- Audit log semua aksi agen dan persetujuan.

**Non-goals (tidak dibangun):**

- Akun login untuk toko mitra.
- Integrasi WhatsApp Business API. Pesan dikirim lewat link wa.me yang sudah terisi.
- Pembayaran online atau payment gateway.
- Aplikasi mobile native.
- Multi-agent atau framework agen pihak ketiga.

## Fitur, user story, dan acceptance criteria

Setiap fitur punya kriteria yang bisa diuji langsung di aplikasi berjalan dan terlihat di video demo.

### Aturan bisnis

Default sementara, divalidasi lewat survei P9 dan P10. Jika mayoritas responden memakai persentase, rumus tagihan diganti menjadi terjual x harga jual x (1 - persen toko) dan kolom harga setor dihapus.

- **Model tagihan: harga setor.** Toko membayar harga setor per produk yang ditetapkan penitip dan bebas menentukan harga jualnya sendiri.
- **Barang sisa tetap di toko** dan menjadi stok awal periode berikutnya. Yang ditarik hanya barang expired atau rusak, dicatat sebagai retur.
- **Terjual** = stok awal + kirim - sisa - retur. Stok awal = sisa pada laporan periode sebelumnya, 0 untuk periode pertama.
- **Tagihan per toko** = jumlah terjual x harga setor untuk semua produk. Harga setor disalin ke invoice\_items saat invoice dibuat, jadi perubahan harga tidak mengubah tagihan lama.
- **Toko belum lapor** tidak dibuatkan invoice dan tampil sebagai “belum lapor” di layar approval.
- **Terjual negatif** (sisa + retur melebihi stok awal + kirim) ditandai selisih janggal dan tidak dibuatkan invoice sampai laporannya dikoreksi.
- **Laporan harus lengkap.** Laporan baru bisa dikonfirmasi jika semua produk yang punya stok sudah terisi. Baris yang hilang bukan berarti sisa 0.
- **Laporan periode sebelumnya tidak ada** padahal pernah ada kiriman: toko ditahan, stok awal tidak dianggap 0.
- **Satu invoice per toko per periode.** Menjalankan instruksi lagi menimpa invoice berstatus draft atau rejected, dan melewati invoice yang sudah approved, sent, atau paid.

### F0. Data master dan pengiriman

**User story:** Sebagai penitip, saya ingin mencatat produk, toko, dan setiap pengiriman titipan agar agen punya data yang benar.

- [ ] CRUD produk (nama, harga setor, harga jual saran, masa simpan dalam hari).
- [ ] CRUD toko (nama, alamat, nomor WhatsApp, koordinat opsional).
- [ ] Catat pengiriman: toko, tanggal, daftar produk dan jumlah, berstatus draft atau dikirim.
- [ ] Catat laporan sisa dan retur per toko per periode.

### F1. Satu kalimat, satu siklus tagihan

**User story:** Sebagai penitip, saya ingin cukup mengetik satu instruksi agar agen merekap dan menyiapkan tagihan semua toko, lalu saya tinggal menyetujui.

- [ ] Input instruksi bebas, contoh: “Rekap dan tagih semua toko bulan Desember”.
- [ ] Agen berjalan di background, UI menampilkan timeline langkah: tool yang dipanggil, input, output, durasi.
- [ ] Setiap angka (terjual, tagihan, total) dihitung tool PHP, bukan oleh LLM.
- [ ] Agen berhenti di status menunggu persetujuan sebelum tagihan dibuat final.
- [ ] Layar approval menampilkan ringkasan per toko dengan aksi setujui, edit, atau tolak, plus tombol setujui semua.
- [ ] Edit hanya mengubah qty sisa dan retur. PHP menyimpannya ke laporan sisa, lalu menghitung ulang invoice. Qty terjual dan total tidak bisa diketik langsung.
- [ ] Setelah disetujui, PHP (bukan LLM) mengubah invoice menjadi approved dan membuat link wa.me per toko. Status sent dicatat saat pemilik menekan tombol kirim, dan paid saat pemilik menandai lunas.
- [ ] Agen berhenti dengan pesan jelas jika melewati 8 langkah atau API LLM gagal.

### F2. Foto nota atau rak menjadi data

**User story:** Sebagai penitip, saya ingin memfoto nota atau rak di toko agar sisa barang tercatat tanpa mengetik.

- [ ] Upload foto (JPG atau PNG, maksimal 5 MB) untuk satu toko.
- [ ] DeepSeek mengembalikan JSON: produk, jumlah sisa, jumlah retur.
- [ ] Hasil tampil berdampingan dengan foto, setiap baris bisa diedit sebelum disimpan.
- [ ] Produk yang tidak dikenali ditandai untuk dipilih manual.

### F3. Rekomendasi alokasi titipan berikutnya

**User story:** Sebagai penitip, saya ingin tahu berapa yang harus dikirim ke tiap toko bulan depan agar barang tidak menumpuk atau kosong.

- [ ] Hitung tingkat laku (sell-through) per toko per produk dari 1 sampai 3 periode terakhir.
- [ ] Aturan deterministik: tingkat laku = terjual dibagi (stok awal + kirim). Di atas 85%, kiriman berikutnya = kiriman periode terakhir x 1,2 dibulatkan ke atas. 40% sampai 85% tetap sama dengan kiriman periode terakhir. Di bawah 40%, kiriman periode terakhir x 0,8 dibulatkan ke bawah. Di bawah 30% selama 3 periode berturut-turut ditandai berhenti titip.
- [ ] Jika hasil rekomendasi 0, sisa di toko 0, dan toko belum ditandai berhenti titip untuk produk itu, rekomendasikan 1 unit.
- [ ] Alasan per baris dibuat PHP dari template. LLM hanya menulis ringkasan keseluruhan dalam bahasa sederhana.
- [ ] Penitip bisa menerima rekomendasi menjadi draf pengiriman berikutnya.

Ambang 85%, 40%, 30%, dan besaran 20% adalah asumsi awal dan disesuaikan setelah hasil survei masuk.

## Daftar layar

MVP terdiri dari 13 layar. Layar 7, 9, dan 10 adalah yang paling sering muncul di video, jadi desainnya diprioritaskan.

| No | Layar | Isi utama | Fitur |
| --- | --- | --- | --- |
| 1 | Login | Form login dan info akun demo untuk juri | - |
| 2 | Dashboard | Ringkasan periode: total terjual, tagihan belum dibayar, toko belum lapor, tombol ke agen | F0 |
| 3 | Produk | Daftar dan form produk (harga jual, harga setor, masa simpan) | F0 |
| 4 | Toko mitra | Daftar dan form toko (nomor WhatsApp, lokasi) | F0 |
| 5 | Pengiriman | Daftar pengiriman dan form multi-produk per toko | F0 |
| 6 | Laporan sisa | Pilih toko dan periode, isi manual atau upload foto | F2 |
| 7 | Konfirmasi foto | Foto di kiri, tabel hasil baca di kanan, baris bisa diedit | F2 |
| 8 | Agen | Kotak instruksi, contoh instruksi, riwayat tugas | F1, F3 |
| 9 | Detail tugas agen | Timeline langkah live: tool, input, output, durasi | F1, F3 |
| 10 | Approval | Ringkasan per toko, tanda selisih, setujui, edit, tolak, setujui semua | F1 |
| 11 | Tagihan | Daftar invoice, status, link wa.me, tombol tandai terkirim dan lunas, detail invoice siap cetak | F1 |
| 12 | Rekomendasi kiriman | Usulan per toko dan produk, alasan, tombol jadikan draf pengiriman | F3 |
| 13 | Audit log | Riwayat aksi agen dan persetujuan: siapa, apa, kapan | F1 |

## Skenario demo

Video direkam satu take dalam 2 menit 50 detik, menyisakan 10 detik cadangan dari batas 3 menit. Rekaman lewat 3 menit hanya dinilai sampai menit ketiga.

**Data dummy yang disiapkan:**

- Penitip: Bu Rina, produsen keripik dan kue kering (fiktif).
- 6 produk, 15 toko mitra, data Oktober sampai Desember 2026 (3 periode, dibutuhkan aturan berhenti titip).
- Kondisi yang sengaja ditanam: 2 toko belum lapor (salah satunya Warung Bu Sari, dilaporkan lewat foto saat demo), 1 toko dengan selisih janggal (sisa + retur melebihi stok awal + kirim), 1 toko dengan tingkat laku di bawah 30% selama 3 periode, dan 1 toko yang jumlahnya tidak cocok dengan catatan pemilik untuk ditolak saat demo.
- 1 foto nota tulisan tangan yang jelas untuk Warung Bu Sari (fiktif).

**Naskah:**

1. **0:00 sampai 0:15.** Dashboard periode Desember: 15 toko, 2 belum lapor.
2. **0:15 sampai 0:45.** Upload foto nota Warung Bu Sari. Hasil baca tampil di samping foto, satu baris dikoreksi, lalu disimpan. Jumlah belum lapor turun menjadi 1.
3. **0:45 sampai 1:30.** Ketik “Rekap dan tagih semua toko bulan Desember”. Timeline menampilkan ambil\_pengiriman, ambil\_laporan\_sisa, hitung\_rekap, cek\_selisih (menandai toko janggal dan toko belum lapor), buat\_draf\_invoice, lalu ajukan\_persetujuan.
4. **1:30 sampai 2:15.** Layar approval: toko dengan selisih janggal tampil sebagai ditahan tanpa invoice. Satu toko ditolak karena jumlahnya tidak cocok dengan catatan pemilik, toko lainnya disetujui. Link wa.me terbentuk, satu diklik untuk menunjukkan pesan terisi.
5. **2:15 sampai 2:40.** Ketik “Berapa yang harus dikirim ke tiap toko bulan Januari?”. Rekomendasi tampil: naik, turun, dan satu toko disarankan berhenti titip.
6. **2:40 sampai 2:50.** Audit log: siapa menyetujui dan menolak apa, kapan.

**Syarat sebelum rekam:**

- [ ] Skenario berjalan tanpa error 10 kali berturut-turut di aplikasi yang sudah di-deploy
- [ ] Durasi langkah 3 dan 5 diukur. Jika agen terlalu lama, kurangi jumlah toko atau panggilan LLM, bukan memotong video
- [ ] Data di-reset ke kondisi awal sebelum take (perintah `demo:reset`, juga tersedia sebagai tombol di akun demo agar juri berikutnya mendapat data segar)
- [ ] Versi aplikasi di video sama dengan versi di link deployment dan repo

## Desain agen

Satu agen dengan 7 tools, agent loop ditulis sendiri di Laravel, dan satu gerbang persetujuan sebelum tagihan keluar. LLM hanya memilih langkah, semua angka dihitung PHP.

| Tool | Fungsi | Jenis |
| --- | --- | --- |
| ambil\_pengiriman | Data titipan semua toko untuk satu periode | Baca |
| ambil\_laporan\_sisa | Sisa dan retur semua toko, plus daftar toko belum lapor | Baca |
| hitung\_rekap | Terjual dan tagihan semua toko sesuai aturan bisnis, melewati toko belum lapor | Hitung |
| cek\_selisih | Tandai toko dengan terjual negatif atau selisih janggal | Hitung |
| buat\_draf\_invoice | Buat atau timpa invoice draft atau rejected beserta invoice\_items, melewati yang sudah approved, sent, atau paid | Tulis draf |
| ajukan\_persetujuan | Hentikan loop dan buka layar approval | Gerbang |
| hitung\_rekomendasi | Usulan jumlah kirim periode berikutnya per toko dan produk | Hitung |

Pengiriman tagihan sengaja tidak tersedia sebagai tool LLM. Setelah pemilik menyetujui, PHP yang mengubah status dan membuat link wa.me. Karena setiap tool memproses semua toko sekaligus, skenario tagih penuh selesai dalam sekitar 6 langkah dari batas 8.

*Diagram: Agen hanya bisa menagih setelah pemilik menyetujui (alur agent loop · 1 gerbang persetujuan)*

+ Instruksi pemilik
+ LLM pilih langkah
+ Minta setuju?
+ Tool PHP dijalankan
+ Ringkasan selesai
+ Menunggu persetujuan
+ PHP buat link wa.me
+ Ditolak, dicatat
+ Lebih dari 8 langkah atau API LLM gagal: tugas berhenti dengan status gagal dan pesan yang jelas.
+ Instruksi pemilik → LLM pilih langkah
+ LLM pilih langkah → Minta setuju?
+ Minta setuju? → Tool PHP dijalankan: tidak
+ Tool PHP dijalankan → LLM pilih langkah: hasil dikirim balik ke LLM, langkah dicatat
+ Minta setuju? → Menunggu persetujuan: ya
+ LLM pilih langkah → Ringkasan selesai: tidak ada tool call
+ Menunggu persetujuan → PHP buat link wa.me: setujui
+ Menunggu persetujuan → Ditolak, dicatat: tolak

Loop berulang selama LLM meminta tool biasa. Begitu LLM memanggil ajukan\_persetujuan, loop berhenti. Setelah pemilik menyetujui, PHP yang membuat link wa.me, bukan LLM.

Fitur foto nota (F2) memakai panggilan DeepSeek terpisah dengan output JSON, bukan bagian agent loop, karena hasilnya wajib dikonfirmasi pengguna sebelum masuk data.

## Kebutuhan non-fungsional

Stabilitas saat demo lebih penting daripada jumlah fitur, karena live demo dan fungsionalitas berbobot 50% di babak final.

| Aspek | Kebutuhan |
| --- | --- |
| Ketersediaan | Link deployment aktif tanpa login (atau dengan akun demo) sampai 19 Januari 2027 |
| Waktu respons | Halaman biasa di bawah 2 detik. Agen boleh lebih lama karena berjalan di background dengan progres terlihat |
| Ketahanan error | Kegagalan API LLM, kuota habis, atau JSON tidak valid ditangani dengan pesan jelas dan opsi coba lagi, tanpa layar error mentah |
| Batas agen | Maksimal 8 langkah per tugas, setiap tool memproses semua toko sekaligus, timeout per panggilan LLM 30 detik |
| Keamanan | Aksi kritis hanya lewat approval, semua tercatat di audit log, API key hanya di .env server |
| Privasi data | Seluruh data demo sintetis. Foto nota tidak dikirim ke pihak lain selain penyedia LLM |
| Penggantian LLM | Provider LLM dipilih lewat .env (DeepSeek utama, Gemini cadangan) tanpa mengubah kode |
| Dokumentasi | README memuat 9 bagian wajib dari guidebook, termasuk demo credential |
| Job queue | tries = 1, timeout 300 detik, retry\_after 330 detik di config/queue.php (harus lebih besar dari timeout), kunci per tugas agar satu instruksi tidak berjalan dua kali |
| Penyimpanan foto | Railway Bucket (S3), tidak hilang saat redeploy, bisa dibaca web dan worker |

## Tech stack dan arsitektur

Stack dipilih agar setiap lapisan bisa dijelaskan tim sendiri di sesi tanya jawab: tanpa framework agen, tanpa TypeScript strict, tanpa Redis atau WebSocket.

| Lapisan | Pilihan | Alasan |
| --- | --- | --- |
| Backend | Laravel 12 + Breeze (React JSX) | MVC, validasi, ORM sudah dikuasai tim |
| Frontend | React (JSX) + Inertia + Tailwind | Render dari controller Laravel tanpa REST API terpisah |
| Database | MySQL | Data relasional titipan, laporan, invoice |
| LLM | DeepSeek API (model deepseek-flash) via Http client Laravel, Gemini sebagai cadangan | Function calling dan baca gambar, provider dipilih lewat .env |
| Proses agen | Laravel Queue, driver database | Agen memanggil LLM berkali-kali, jadi dijalankan di background agar request tidak timeout |
| Progres di UI | Polling tiap 2 detik | Lebih sederhana dan stabil daripada WebSocket |
| Deploy | Railway (web, worker, MySQL) | Satu platform, link aktif untuk juri |

*Diagram: Agen berjalan di worker, browser hanya memantau progres (arsitektur · 5 komponen di Railway dan luar)*

+ Railway
  + Web Laravel · Controller, validasi · layar approval
  + Queue worker · AgentRunner + tools · batas 8 langkah
  + MySQL · data titipan, laporan, invoice · agent\_steps untuk timeline, audit\_logs untuk riwayat
+ Browser pemilik · React + Inertia · polling tiap 2 detik
+ LLM provider · DeepSeek (utama) · Gemini (cadangan)
+ Browser pemilik ↔ Web Laravel
+ Web Laravel → Queue worker
+ Queue worker ↔ LLM provider
+ Web Laravel ↔ MySQL
+ Queue worker ↔ MySQL

Web Laravel menerima instruksi dan mengirim tugas ke queue. Worker menjalankan agent loop, memanggil LLM, dan menulis tiap langkah ke MySQL. Browser membaca langkah itu lewat polling untuk timeline.

## Model data ringkas

Sebelas tabel inti (di luar users) cukup untuk MVP. Skema detail (kolom, tipe, index) disusun di dokumen teknis terpisah.

| Tabel | Isi utama | Relasi |
| --- | --- | --- |
| products | nama, harga\_setor, harga\_jual\_saran, masa\_simpan\_hari | - |
| stores | nama, alamat, no\_whatsapp, lat, lng | - |
| shipments | store\_id, tanggal, periode, status (draft, dikirim) | milik stores |
| shipment\_items | shipment\_id, product\_id, qty\_kirim | milik shipments, products |
| stock\_reports | store\_id, periode (unik per toko), sumber (form/foto), foto\_path, status\_konfirmasi | milik stores |
| stock\_report\_items | stock\_report\_id, product\_id, qty\_sisa, qty\_retur | milik stock\_reports, products |
| invoices | store\_id, periode (unik per toko), total, status, decided\_by, decided\_at, rejected\_reason, sent\_at, paid\_at | milik stores |
| invoice\_items | invoice\_id, product\_id, stok\_awal, qty\_kirim, qty\_sisa, qty\_retur, qty\_terjual, harga\_setor, subtotal | milik invoices, products |
| audit\_logs | user\_id, agent\_task\_id, aksi, subjek, sebelum\_json, sesudah\_json (hanya ditambah) | milik users |
| agent\_tasks | instruksi, status, langkah\_terakhir, hasil, error | punya banyak agent\_steps |
| agent\_steps | agent\_task\_id, urutan, tool, input\_json, output\_json, durasi\_ms | milik agent\_tasks |

Status agent\_tasks: planning, running, waiting\_approval, executing, done, failed. Status invoices: draft, approved, rejected, sent, paid. Audit log memakai agent\_steps untuk aksi agen dan audit\_logs untuk aksi pemilik, sehingga riwayat tetap ada saat invoice rejected ditimpa.

## Timeline dan pembagian peran

Semua fitur MVP selesai 3 Januari 2027, sehingga tersisa 3 hari untuk video, poster, dan upload sebelum karya dikunci.

*Chart: Fitur selesai 3 Januari, karya dikunci 6 Januari (jadwal kerja · 21 Des 2026 s.d. 6 Jan 2027)*

+ Rencana kerja harian, Desember 2026 sampai Januari 2027
+ 21 Des · 28 Des · 4 Jan
+ Setup repo + tes deploy · 21 Des s.d. 23 Des
+ Sebar dan rekap survei · 23 Des s.d. 25 Des
+ F0: skema, CRUD, tools · 24 Des s.d. 26 Des
+ F1: agen + approval · 27 Des s.d. 29 Des
+ F2 foto + F3 rekomendasi · 30 Des s.d. 1 Jan
+ Stabilisasi + README · 2 Jan s.d. 3 Jan
+ Proposal (paralel) · 24 Des s.d. 5 Jan
+ Video + poster · 4 Jan s.d. 5 Jan
+ Upload karya · 6 Jan

Upload dijadwalkan siang 6 Januari, bukan mendekati 23.59 WIB, karena sistem menolak unggahan yang terlambat 1 menit.

| Peran | Tanggung jawab | Anggota |
| --- | --- | --- |
| Teknis 1: backend dan agen | Skema database, tools, agent loop, integrasi DeepSeek, queue, deploy Railway, README | Belum diisi |
| Teknis 2: frontend dan UI | Layar React, timeline agen, layar approval, konfirmasi foto nota, desain UI | Belum diisi |
| Ide dan dokumen | Survei Google Form dan rekap hasilnya, data dummy, proposal, poster, naskah dan rekaman video, pitch deck | Belum diisi |

Anggota bagian ide tetap wajib memahami alur agent loop dan arsitektur, karena guidebook mewajibkan semua anggota yang presentasi di final mampu menjelaskan kode dan logika agen.

## Risiko dan mitigasi

Risiko terbesar adalah agen gagal saat live demo, karena demonstrasi live berbobot 30% di final.

| Risiko | Dampak | Mitigasi |
| --- | --- | --- |
| Saldo DeepSeek habis atau API gagal saat juri menguji | Agen tidak jalan | Pesan error rapi, pantau saldo sampai 19 Januari 2027, provider Gemini cadangan lewat .env |
| LLM salah memanggil tool atau argumen salah | Hasil rekap keliru | Validasi argumen di PHP, angka dihitung tool deterministik, batas 8 langkah |
| Foto nota salah dibaca | Sisa stok keliru | Layar konfirmasi wajib, baris bisa diedit, foto demo yang jelas |
| Deploy gagal mendekati deadline | Karya tidak dinilai | Tes deploy Railway dari 23 Desember, deploy ulang tiap fitur selesai |
| Responden survei terlalu sedikit | Bagian masalah lemah (bobot 20%) | Sebar sejak 23 Desember ke grup UMKM, kantin, dan koperasi, minta pemilik warung meneruskan ke penitipnya, tambah 1 data sekunder |
| Scope melebar | MVP tidak stabil | Fitur di luar MVP masuk roadmap dan tidak dikerjakan |
| Anggota tidak paham kode agen | Nilai penguasaan teknis turun (bobot 25%) | Agent loop ditulis sendiri tanpa framework, walkthrough kode bersama sebelum final |

## Batasan sistem dan roadmap

Takar versi lomba hanya melayani satu penitip dan toko tidak ikut memakai aplikasi. Roadmap memperluas keduanya secara bertahap, dimulai dari pilot dengan responden survei yang bersedia mencoba.

**Batasan versi lomba:**

- Satu akun penitip, belum multi-penitip.
- Toko tidak login, laporan sisa diisi penitip atau lewat foto.
- Pesan tagihan lewat link wa.me yang dikirim manual, belum otomatis.
- Belum ada pembayaran online, status lunas ditandai manual.
- Akurasi baca foto bergantung pada kejelasan tulisan dan foto.
- Rekomendasi kiriman memakai aturan sederhana, belum memperhitungkan musim atau hari libur.

**Roadmap setelah lomba:**

*Diagram: Takar diperluas dari 1 penitip ke banyak penitip dalam 3 fase (roadmap setelah lomba · 3 fase dengan syarat lanjut)*

+ Fase 1: Pilot
  + Uji dengan 2 sampai 3 penitip
  + dari responden survei
  + Perbaiki akurasi foto nota
  + Ukur waktu rekap nyata
  + Lanjut jika: 1 siklus penuh
  + dipakai tanpa bantuan tim
+ Fase 2: Toko ikut serta
  + Link laporan sisa untuk toko
  + Pengingat lapor otomatis
  + WhatsApp Business API
  + Toko menandai lunas sendiri
  + Lanjut jika: separuh toko
  + lapor sendiri tiap periode
+ Fase 3: Skala
  + Multi-penitip, satu platform
  + Bayar tagihan lewat QRIS
  + Rute kunjungan di peta
  + Langganan bulanan murah
  + Target: penitip di luar
  + lingkaran narasumber
+ Fase 1: Pilot → Fase 2: Toko ikut serta
+ Fase 2: Toko ikut serta → Fase 3: Skala

Setiap fase baru dimulai jika syarat lanjut fase sebelumnya terpenuhi, sehingga pengembangan mengikuti pemakaian nyata, bukan asumsi.

## Checklist kepatuhan lomba

Semua butir di bawah wajib tercentang sebelum upload 6 Januari 2027. Satu berkas hilang berarti karya tidak dinilai.

**Berkas preliminary:**

- [ ] Proposal teknis PDF, maksimal 10 halaman isi, A4, margin kiri 4 cm dan sisi lain 3 cm, spasi 1,5, Bahasa Indonesia, maksimal 10 MB
- [ ] Proposal memakai unified cover resmi dan memuat 3 sampai 6 screenshot aplikasi di lampiran
- [ ] Proposal memuat deklarasi penggunaan alat AI
- [ ] Poster 4:5 minimal 1080 x 1350 px dengan QR code ke preview karya
- [ ] Repo GitHub publik dengan README 9 bagian (header, key feature, tech stack, prerequisites, env, getting started, usage example, demo credential, license)
- [ ] Link aplikasi berjalan, dapat diakses tanpa login atau dengan akun demo
- [ ] Video 90 detik sampai 3 menit, minimal 720p, satu take tanpa potongan, menampilkan tool calling dan titik persetujuan
- [ ] Surat pernyataan orisinalitas sesuai template, ditandatangani ketua
- [ ] Penamaan berkas: SoftDev\_\[NamaTim\]*\[NamaKetuaTim\]*\[Jenis\].pdf

**Aturan karya:**

- [ ] Semua data sintetis atau dummy
- [ ] Sumber library, aset, dan data tercantum
- [ ] Tidak ada perubahan kode setelah 6 Januari 2027 23.59 WIB

**Final (jika lolos):**

- [ ] Pitch deck dengan daftar library dan lisensinya, diunggah sebelum 16 Januari 2027 23.59 WIB
- [ ] Video cadangan siap sebelum 17 Januari 2027
- [ ] Semua anggota mampu menjelaskan agent loop dan arsitektur

## Pertanyaan terbuka

- [x] Nama tim: SeporsiKemenanganSebelumLulus.
- [ ] Susunan tim: 2 teknis, 1 ide dan dokumen. Nama anggota per peran belum diisi.
- [x] Versi Laravel: Laravel 12 + Breeze (React JSX).
- [ ] Siapa yang menghitung sisa stok di toko: penitip sendiri atau toko melapor? Dijawab survei P6, menentukan bentuk F2.
- [ ] Apakah toko biasa memberi nota? Dijawab survei P6. Jika mayoritas tidak memberi nota, F2 memakai foto rak.
- [ ] Ambang rekomendasi F3 (85%, 40%, 30%) sesuai kebiasaan penitip?
- [ ] Siapa yang top-up saldo DeepSeek, dan metode pembayarannya apa?
- [ ] Rekap hasil survei ke tabel bukti lapangan paling lambat 25 Desember 2026, lalu sesuaikan prioritas fitur dengan jawaban P17.
- [ ] Model tagihan harga setor atau persentase? Dijawab survei P9, default sementara harga setor.
- [ ] Barang sisa tetap di toko atau ditarik? Dijawab survei P10, default sementara tetap di toko.
