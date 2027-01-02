{{-- Halaman galat berdiri sendiri: tanpa Vite, Inertia, sesi, atau database, supaya tetap tampil saat salah satunya bermasalah. --}}
<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="theme-color" content="#F2F3F5">
        <meta name="robots" content="noindex">
        <title>{{ $judul }} - Takar</title>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700&display=swap" rel="stylesheet">
        <style>
            * { box-sizing: border-box; margin: 0; }
            body { min-height: 100vh; min-height: 100dvh; display: grid; place-items: center; padding: 24px 16px calc(24px + env(safe-area-inset-bottom, 0px)); background: #F2F3F5; color: #111214; font: 500 14px/22px "Plus Jakarta Sans", system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
            main { width: 100%; max-width: 440px; padding: 36px 28px 28px; border-radius: 22px; background: #fff; box-shadow: 0 1px 2px rgba(17,18,20,.03); text-align: center; }
            img { width: 56px; height: 56px; }
            h1 { margin: 20px 0 8px; font-size: 26px; line-height: 33px; font-weight: 600; letter-spacing: -.03em; text-wrap: balance; }
            p { color: #50545D; text-wrap: pretty; }
            a { display: flex; align-items: center; justify-content: center; height: 46px; margin-top: 24px; border-radius: 14px; color: #fff; font-weight: 600; text-decoration: none; background: linear-gradient(180deg,#3C3E44 0%,#1A1B1E 52%,#0E0F11 100%); box-shadow: inset 0 1px 0 rgba(255,255,255,.22), inset 0 -2px 0 rgba(0,0,0,.38), 0 8px 16px -8px rgba(17,18,20,.6); touch-action: manipulation; }
            a:active { transform: translateY(1px); }
            a:focus-visible { outline: 2px solid #2F5BEA; outline-offset: 2px; }
            small { display: block; margin-top: 16px; font-size: 12px; color: #666B75; }
        </style>
    </head>
    <body>
        <main>
            <img src="/favicon.svg" alt="" width="56" height="56">
            <h1>{{ $judul }}</h1>
            <p>{{ $isi }}</p>
            {{-- _top: dari dalam aplikasi, halaman ini dibuka di bingkai. --}}
            <a href="{{ $ke ?? '/' }}" target="_top">{{ $tombol ?? 'Ke Beranda' }}</a>
            <small>Kode {{ $kode }}</small>
        </main>
    </body>
</html>
