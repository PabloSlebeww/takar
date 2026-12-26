#!/bin/bash
# Layanan worker: menjalankan tugas antrean (agen). Satu percobaan per tugas; tugas yang terputus
# dianggap gagal setelah retry_after (DB_QUEUE_RETRY_AFTER=330 detik), bukan diulang diam-diam.
set -e
php artisan config:cache
exec php artisan queue:work --timeout=300 --tries=1 --max-time=3600
