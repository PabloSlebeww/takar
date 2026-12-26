#!/bin/bash
# Satu layanan untuk paket gratis Railway: antrean (agen) dan penjadwal (bersihkan demo, cadangan) berjalan di
# latar, lalu server web bawaan Railpack (storage:link, optimize, FrankenPHP). Migrasi ada di pre-deploy.

# Antrean: satu percobaan per tugas; keluar tiap jam (--max-time) lalu dinyalakan lagi oleh loop ini.
(
    while true; do
        php artisan queue:work --timeout=300 --tries=1 --max-time=3600 || echo "queue:work berhenti ($?), menyala lagi"
        sleep 2
    done
) &

# Penjadwal Laravel (routes/console.php).
(
    while true; do
        php artisan schedule:work || echo "schedule:work berhenti ($?), menyala lagi"
        sleep 5
    done
) &

exec /start-container.sh
