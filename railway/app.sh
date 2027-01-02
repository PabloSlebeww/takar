#!/bin/bash
# Satu layanan untuk paket gratis Railway: antrean (agen) dan penjadwal (bersihkan demo, cadangan) berjalan di
# latar, lalu server web bawaan Railpack (storage:link, optimize, FrankenPHP). Migrasi ada di pre-deploy.
#
# Saat deploy ulang Railway mengirim SIGTERM, lalu SIGKILL setelah RAILWAY_DEPLOYMENT_DRAINING_SECONDS.
# SIGTERM diteruskan ke proses PHP sungguhan: queue:work menyelesaikan job yang sedang jalan lalu keluar.
# Job agen yang tetap terbunuh ditandai gagal oleh JalankanTugasAgen::failed() setelah retry_after.

# Jalankan perintah terus-menerus (menyala lagi bila berhenti) sampai SIGTERM. Perintah berjalan di latar lalu
# ditunggu dengan `wait`, karena bash menunda trap selama ada proses latar depan.
jalankan_terus() {
    local jeda=$1 pid='' berhenti=0
    shift
    trap 'berhenti=1; [ -n "$pid" ] && kill -TERM "$pid" 2>/dev/null' TERM INT
    while [ "$berhenti" = 0 ]; do
        "$@" &
        pid=$!
        wait "$pid"
        local status=$?
        if [ "$berhenti" = 1 ]; then
            wait "$pid" 2>/dev/null # wait pertama terpotong trap; tunggu proses selesai dengan rapi
            break
        fi
        echo "$* berhenti ($status), menyala lagi"
        sleep "$jeda"
    done
}

# Antrean: satu percobaan per tugas; keluar tiap jam (--max-time) lalu dinyalakan lagi. Saat kosong dicek tiap
# 0,5 detik (bawaan Laravel 3 detik) supaya perintah ke agen langsung dikerjakan.
jalankan_terus 2 php artisan queue:work --sleep=0.5 --timeout=300 --tries=1 --max-time=3600 &
ANTREAN=$!

# Penjadwal Laravel (routes/console.php).
jalankan_terus 5 php artisan schedule:work &
JADWAL=$!

/start-container.sh &
WEB=$!

henti() {
    kill -TERM "$ANTREAN" "$JADWAL" "$WEB" 2>/dev/null
}
trap henti TERM INT

# Web mati (atau SIGTERM datang): hentikan semuanya dan tunggu sampai selesai.
wait "$WEB"
STATUS=$?
henti
wait
exit "$STATUS"
