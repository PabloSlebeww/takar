#!/bin/bash
# Layanan cron: penjadwal Laravel (bersihkan demo 03:00, cadangan database 02:00).
set -e
php artisan config:cache
exec php artisan schedule:work
