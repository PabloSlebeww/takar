<?php

return [
    /*
     * Satu akun demo tetap untuk komputer pengembang, dibuat DatabaseSeeder (jangan --seed di production).
     * Pengunjung production memakai "Coba demo": akun sendiri per pengunjung (DemoController).
     */
    'demo' => [
        'nama' => 'Naffy',
        'email' => env('TAKAR_DEMO_EMAIL', 'demo@takar.test'),
        'password' => env('TAKAR_DEMO_PASSWORD', 'takar-demo'),
    ],

    // Program mysqldump untuk takar:cadangkan (di Railway dari paket default-mysql-client).
    'mysqldump' => env('MYSQLDUMP_PATH', 'mysqldump'),

    // Layanan AI (format OpenAI-compatible). Kunci hanya dari env, tidak pernah ke log atau props.
    'llm' => [
        'base_url' => env('LLM_BASE_URL', 'https://api.deepseek.com'),
        'key' => env('LLM_API_KEY'),
        'model' => env('LLM_MODEL', 'deepseek-flash'),
        'timeout' => 30,
        'matikan_berpikir' => (bool) env('LLM_MATIKAN_BERPIKIR', true), // kirim thinking: disabled (DeepSeek); false untuk model lain
        'kuota_harian' => 40,
    ],
];
