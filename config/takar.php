<?php

return [
    /*
     * Akun demo untuk juri (DESIGN.md §6.1). Ditampilkan di layar login bila `tampil` aktif.
     * Datanya contoh semua; keluar dari akun mengosongkan sesi sehingga data contoh kembali seperti awal.
     */
    'demo' => [
        'tampil' => env('TAKAR_DEMO_TAMPIL', true),
        'nama' => 'Naffy',
        'email' => env('TAKAR_DEMO_EMAIL', 'demo@takar.test'),
        'password' => env('TAKAR_DEMO_PASSWORD', 'takar-demo'),
    ],

    // Program mysqldump untuk takar:cadangkan (di Railway dari paket default-mysql-client).
    'mysqldump' => env('MYSQLDUMP_PATH', 'mysqldump'),
];
