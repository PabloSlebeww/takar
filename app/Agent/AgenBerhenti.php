<?php

namespace App\Agent;

use RuntimeException;

/** Tugas berhenti karena pilihan model tidak bisa dijalankan (tool tidak ada, argumen salah, batas langkah). */
final class AgenBerhenti extends RuntimeException {}
