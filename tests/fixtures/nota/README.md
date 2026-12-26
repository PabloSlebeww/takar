# Foto nota untuk uji akurasi

Sepuluh foto di folder ini adalah nota **tiruan**, bukan nota asli dari toko. Pemilik belum punya foto nota tulisan tangan, jadi nota dibuat dengan `buat.mjs`. Isinya meniru catatan sisa titipan warung: huruf tangan (Ink Free, Segoe Print, Mistral), huruf yang digoyang satu per satu, singkatan ("Kstngl", "Ptr salju"), tanda "-" untuk 0, angka retur setelah garis miring, satu angka yang dicoret lalu diganti, pensil, kertas kusut, foto miring atau berperspektif, cahaya redup, lampu kuning, bayangan, dan sedikit buram.

`expected.json` berisi isi sebenarnya tiap nota. Jalankan dengan kunci asli:

    php artisan takar:uji-baca-nota

Hasil 28 Des 2026 (deepseek-flash): 43 / 44 baris benar (97%). Satu-satunya yang salah: "2/-" terbaca 21.

Karena tulisannya buatan komputer, angka ini lebih baik daripada yang bisa diharapkan dari tulisan tangan asli. Kalau ada foto nota asli, ganti fotonya dan `expected.json`, lalu jalankan lagi.

Membuat ulang (butuh `playwright-core` dan Google Chrome): `node tests/fixtures/nota/buat.mjs tests/fixtures/nota`
