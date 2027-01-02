<?php

return [
    /*
     * Satu akun demo tetap untuk komputer pengembang, dibuat DatabaseSeeder (jangan --seed di production).
     * Pengunjung production memakai "Coba demo": akun sendiri per pengunjung (DemoController).
     */
    'demo' => [
        'nama' => 'Bu Rina',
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
        // Kirim thinking: disabled (DeepSeek). Isi false/off/no untuk model lain; nilai yang tidak dikenali tetap true.
        'matikan_berpikir' => filter_var(env('LLM_MATIKAN_BERPIKIR', true), FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE) ?? true,
        'kuota_harian' => 40,
    ],
];
