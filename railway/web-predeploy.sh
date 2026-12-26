#!/bin/bash
# Pre-deploy layanan web: berjalan sekali per deploy, sebelum versi baru menerima permintaan.
set -e
php artisan migrate --force
