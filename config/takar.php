<?php

return [
    /*
     * Akun demo untuk juri (DESIGN.md §6.1). Ditampilkan di layar login bila `tampil` aktif.
     * Datanya contoh semua; keluar dari akun mengosongkan sesi sehingga data contoh kembali seperti awal.
     */
    'demo' => [
        'tampil' => env('TAKAR_DEMO_TAMPIL', true),
        'nama' => 'Bu Rina',
        'email' => env('TAKAR_DEMO_EMAIL', 'demo@takar.test'),
        'password' => env('TAKAR_DEMO_PASSWORD', 'takar-demo'),
    ],
];
